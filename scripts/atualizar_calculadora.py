"""Atualiza a calculadora a partir do pacote oficial da Receita (calculadora-jar.zip).

O pacote traz api-regime-geral.jar, calculadora/db/calculadora-pro.db e codigo-fonte-backend.zip.
O banco do pacote é gerado para o ambiente de testes da Receita: o afterMigrate.sql aplica
ajustes só de teste (vigência retroativa a 2025, regras de 2027 antecipadas, Imposto Seletivo
em 2026). Este script regera o banco a partir do fonte, na mesma ordem do Flyway oficial, sem
os comandos que alteram dados no afterMigrate.sql, como fazia o afterMigrate-pro.sql dos pacotes
antigos.

Provas antes de gravar qualquer arquivo:
  1. Gerado com o afterMigrate.sql inteiro, o banco tem de sair idêntico ao do pacote
     (mesmo esquema e mesmas linhas). Isso prova que a geração reproduz a da Receita.
  2. O banco de produção (sem os comandos de dados do afterMigrate) passa em integrity_check
     e foreign_key_check. O script lista o que ficou de fora e o que mudou em relação ao do pacote.

Uso (na raiz do repositório):
  python scripts/atualizar_calculadora.py <caminho do calculadora-jar.zip>

Grava api-regime-geral.jar e calculadora/db/calculadora-pro.db. Sem dependências fora da
biblioteca padrão.
"""

import io
import os
import re
import sqlite3
import sys
import tempfile
import zipfile
from collections import Counter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO_JAR = os.path.join(RAIZ, "api-regime-geral.jar")
DESTINO_BANCO = os.path.join(RAIZ, "calculadora", "db", "calculadora-pro.db")
COMANDOS_DE_DADOS = {"UPDATE", "INSERT", "DELETE", "REPLACE"}


def somente_leitura(caminho):
    """URI SQLite que abre o arquivo sem criar -journal/-wal/-shm ao lado."""
    return "file:" + caminho.replace("\\", "/") + "?immutable=1"


def ler_pacote(caminho_zip):
    pacote = zipfile.ZipFile(caminho_zip)
    jar = pacote.read("api-regime-geral.jar")
    banco_oficial = pacote.read("calculadora/db/calculadora-pro.db")
    fonte = zipfile.ZipFile(io.BytesIO(pacote.read("codigo-fonte-backend.zip")))
    baseline = [n for n in fonte.namelist() if n.endswith("criacao/B0001__sistema_tributario_completo.sql")]
    if len(baseline) != 1:
        sys.exit("Não achei o B0001 no codigo-fonte-backend.zip; o layout do pacote mudou.")
    pasta_sql = baseline[0][: -len("criacao/B0001__sistema_tributario_completo.sql")]
    return jar, banco_oficial, fonte, pasta_sql


def ler_sql(fonte, pasta_sql, relativo):
    return fonte.read(pasta_sql + relativo).decode("utf-8")


def comandos(script):
    """Divide um script SQL em comandos completos, na ordem em que aparecem."""
    atual = []
    for linha in script.splitlines(keepends=True):
        atual.append(linha)
        texto = "".join(atual)
        if sqlite3.complete_statement(texto):
            yield texto
            atual = []
    resto = "".join(atual)
    if re.sub(r"--[^\n]*", "", resto).strip():
        yield resto


def primeira_palavra(comando):
    sem_comentarios = re.sub(r"--[^\n]*", "", comando).strip()
    return sem_comentarios.split(None, 1)[0].upper() if sem_comentarios else ""


def after_migrate_de_producao(script):
    """Devolve o afterMigrate sem os comandos que alteram dados, e a lista do que saiu."""
    mantidos, removidos = [], []
    for comando in comandos(script):
        if primeira_palavra(comando) in COMANDOS_DE_DADOS:
            removidos.append(comando)
        else:
            mantidos.append(comando)
    return "".join(mantidos), removidos


def executar(conexao, nome, script):
    """Roda um script como o Flyway (mixed=true): numa transação, salvo se tiver PRAGMA foreign_keys,
    que não tem efeito dentro de transação. PRAGMA defer_foreign_keys, usado por várias migrations,
    só funciona dentro dela."""
    sem_comentarios = re.sub(r"--[^\n]*", "", script)
    fora_de_transacao = re.search(r"\bPRAGMA\s+foreign_keys\b", sem_comentarios, re.I)
    try:
        conexao.executescript(script if fora_de_transacao else "BEGIN;\n" + script + "\n;COMMIT;")
    except sqlite3.Error as erro:
        if conexao.in_transaction:
            conexao.execute("ROLLBACK")
        raise RuntimeError(f"Falha em {nome}: {erro}") from erro


def gerar(caminho, fonte, pasta_sql, scripts, banco_oficial_path, after_migrate):
    conexao = sqlite3.connect(caminho, isolation_level=None)
    try:
        preencher(conexao, fonte, pasta_sql, scripts, banco_oficial_path, after_migrate)
    finally:
        conexao.close()


def preencher(conexao, fonte, pasta_sql, scripts, banco_oficial_path, after_migrate):
    executar(conexao, "beforeMigrate.sql", ler_sql(fonte, pasta_sql, "criacao/beforeMigrate.sql"))
    for script in scripts:
        executar(conexao, script, ler_sql(fonte, pasta_sql, script))
    # Histórico do Flyway igual ao do pacote (mesmos scripts e checksums), antes do afterMigrate,
    # como na geração oficial, para o ANALYZE ver as mesmas tabelas.
    conexao.execute("ATTACH DATABASE ? AS oficial", (banco_oficial_path,))
    ddl = conexao.execute(
        "SELECT sql FROM oficial.sqlite_master WHERE name = 'flyway_schema_history' AND type = 'table'"
    ).fetchone()[0]
    conexao.execute(ddl)
    for (indice,) in conexao.execute(
        "SELECT sql FROM oficial.sqlite_master WHERE tbl_name = 'flyway_schema_history' AND type = 'index' AND sql IS NOT NULL"
    ).fetchall():
        conexao.execute(indice)
    conexao.execute("INSERT INTO flyway_schema_history SELECT * FROM oficial.flyway_schema_history")
    # Algumas migrations (V0008 a V0012 no V0074) gravam a versão com datetime('now'): nessas linhas,
    # usa a data da geração oficial, para o banco sair igual ao do pacote.
    conexao.execute(
        """UPDATE VERSAO_BASE_DADO
           SET VRBD_DATA = (SELECT o.VRBD_DATA FROM oficial.VERSAO_BASE_DADO o
                            WHERE o.VRBD_ID = VERSAO_BASE_DADO.VRBD_ID
                              AND o.VRBD_VERSAO_BASE_DADO = VERSAO_BASE_DADO.VRBD_VERSAO_BASE_DADO)
           WHERE date(VRBD_DATA) = date('now')
             AND EXISTS (SELECT 1 FROM oficial.VERSAO_BASE_DADO o
                         WHERE o.VRBD_ID = VERSAO_BASE_DADO.VRBD_ID
                           AND o.VRBD_VERSAO_BASE_DADO = VERSAO_BASE_DADO.VRBD_VERSAO_BASE_DADO)"""
    )
    conexao.execute("DETACH DATABASE oficial")
    executar(conexao, "afterMigrate.sql", after_migrate)
    integridade = conexao.execute("PRAGMA integrity_check").fetchall()
    chaves = conexao.execute("PRAGMA foreign_key_check").fetchall()
    if integridade != [("ok",)] or chaves:
        raise RuntimeError(f"Banco gerado com problema: integrity_check={integridade[:5]} foreign_key_check={chaves[:5]}")


def conteudo(caminho):
    """Esquema e linhas de cada objeto, fora as estatísticas do ANALYZE (dependem da versão do SQLite)."""
    conexao = sqlite3.connect(somente_leitura(caminho), uri=True)
    objetos = conexao.execute(
        "SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name"
    ).fetchall()
    linhas = {}
    for tipo, nome, _ in objetos:
        if tipo == "table":
            linhas[nome] = sorted(conexao.execute(f'SELECT * FROM "{nome}"').fetchall(), key=repr)
    conexao.close()
    return objetos, linhas


def diferencas(caminho_a, caminho_b):
    objetos_a, linhas_a = conteudo(caminho_a)
    objetos_b, linhas_b = conteudo(caminho_b)
    saida = []
    if objetos_a != objetos_b:
        saida.append(("<esquema>", sorted(set(objetos_a) ^ set(objetos_b))))
    for tabela in sorted(set(linhas_a) | set(linhas_b)):
        a, b = Counter(linhas_a.get(tabela, [])), Counter(linhas_b.get(tabela, []))
        if a != b:
            saida.append((tabela, (sum((a - b).values()), sum((b - a).values()))))
    return saida


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    jar, banco_oficial, fonte, pasta_sql = ler_pacote(sys.argv[1])

    with tempfile.TemporaryDirectory() as pasta:
        oficial = os.path.join(pasta, "oficial.db")
        with open(oficial, "wb") as arquivo:
            arquivo.write(banco_oficial)
        historico = sqlite3.connect(somente_leitura(oficial), uri=True)
        scripts = [s for (s,) in historico.execute("SELECT script FROM flyway_schema_history ORDER BY installed_rank")]
        versao = historico.execute("SELECT * FROM VERSAO_BASE_DADO ORDER BY rowid DESC LIMIT 1").fetchone()
        historico.close()

        after_migrate = ler_sql(fonte, pasta_sql, "criacao/afterMigrate.sql")

        reproducao = os.path.join(pasta, "reproducao.db")
        gerar(reproducao, fonte, pasta_sql, scripts, oficial, after_migrate)
        diff = diferencas(reproducao, oficial)
        if diff:
            sys.exit(f"A geração não reproduz o banco do pacote; nada foi gravado. Diferenças: {diff[:10]}")
        print(f"Prova 1 ok: {len(scripts)} migrations + afterMigrate inteiro reproduzem o banco do pacote ({versao[3]}).")

        after_producao, removidos = after_migrate_de_producao(after_migrate)
        producao = os.path.join(pasta, "producao.db")
        gerar(producao, fonte, pasta_sql, scripts, oficial, after_producao)
        alvos = Counter(re.search(r"(?:UPDATE|INTO|FROM)\s+(\w+)", re.sub(r"--[^\n]*", "", c), re.I).group(1) for c in removidos)
        print(f"Prova 2 ok: banco de produção íntegro. Fora do afterMigrate: {len(removidos)} comandos de dados, por tabela: {dict(alvos)}")
        print("Tabelas com linhas diferentes do banco do pacote (só na produção, só no pacote):")
        for tabela, contagem in diferencas(producao, oficial):
            print(f"  {tabela}: {contagem}")

        with open(DESTINO_JAR, "wb") as arquivo:
            arquivo.write(jar)
        with open(producao, "rb") as origem, open(DESTINO_BANCO, "wb") as destino:
            destino.write(origem.read())
    print(f"Gravados {DESTINO_JAR} e {DESTINO_BANCO}.")


if __name__ == "__main__":
    main()
