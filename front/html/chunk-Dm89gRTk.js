import{t as g}from"./chunk-Ck0HN8E3.js";import{t as N$1}from"./main-MMLCSZL3.js";import{o as Q}from"./chunk-DJ420_nq.js";import"./chunk-CS1JgsrM.js";import{g as an,i as Dn}from"./chunk-DHxf_mIu.js";import{Br as tE,Fr as rh,G as KD,Ht as Sr,Lt as SD,Mr as rD,N as H,Vn as eh,Xr as wT,Y as Kp,_ as Dh,a as AI,h as DD,on as Wp,si as zc,tt as Lr,wn as _i,yn as Zp,zr as tD}from"./chunk-D4zswJI4.js";import{r as C}from"./chunk-DeBJBPJz.js";function L(o,a){o&1&&eh(0)}function q(o,a){if(o&1&&Wp(0,L,1,0,`ng-container`,27),o&2){DD();let r=SD(549);Zp(`ngTemplateOutlet`,r)}}function G(o,a){o&1&&eh(0)}function N(o,a){if(o&1&&Wp(0,G,1,0,`ng-container`,27),o&2){DD();let r=SD(551);Zp(`ngTemplateOutlet`,r)}}function k(o,a){o&1&&eh(0)}function A(o,a){if(o&1&&Wp(0,k,1,0,`ng-container`,27),o&2){DD();let r=SD(553);Zp(`ngTemplateOutlet`,r)}}function F(o,a){}function X(o,a){}function w(o,a){}var O=class o{constructor(a,r,n){this.dispositivoService=a;this.router=r;this.elementRef=n}dispositivoService;router;elementRef;subscriptions=new H;dispositivo=``;ngOnInit(){this.setSubscriptions()}ngAfterViewInit(){this.destacarCodigo()}destacarCodigo(){return C(this,null,function*(){let[{default:a},r,n,m]=yield Promise.all([import(`./chunk-BeTk7EL4.js`),import(`./chunk-C0t1eDn4.js`),import(`./chunk-rkIoJprd.js`),import(`./chunk-CFLQxo2t.js`)]);a.registerLanguage(`bash`,r.default),a.registerLanguage(`json`,n.default),a.registerLanguage(`python`,m.default),this.elementRef.nativeElement.querySelectorAll(`pre code[class*="language-"]`).forEach(R=>a.highlightElement(R))})}ngOnDestroy(){this.subscriptions.unsubscribe()}verificarDispositivo(a){this.dispositivo=a}setSubscriptions(){this.subscriptions.add(this.dispositivoService.dispositivo$.subscribe(a=>{this.dispositivo=a,this.verificarDispositivo(a)}))}scrollToSection(a){let r=document.getElementById(a);r&&r.scrollIntoView({behavior:`smooth`})}pythonCode1=`import requests
import json
import os

# Determina caminhos relativos ao script
script_dir = os.path.dirname(os.path.abspath(__file__))
base_dir = os.path.dirname(script_dir)
input_dir = os.path.join(base_dir, 'input')
output_dir = os.path.join(base_dir, 'output')

url = "http://localhost:8080/api/calculadora/regime-geral"

# Carrega dados de entrada
input_file = os.path.join(input_dir, 'entrada-regime-geral.json')
with open(input_file, 'r', encoding='utf-8') as file:
    body = json.load(file)

# Chama API da calculadora
response = requests.post(url, json=body, headers={'Content-Type': 'application/json'})

if response.status_code == 200:
    # Salva resultado do c\xE1lculo
    output_file = os.path.join(output_dir, 'saida-regime-geral.json')
    with open(output_file, 'w', encoding='utf-8') as file:
        json.dump(response.json(), file, indent=2, ensure_ascii=False)
    
    print("Calculo de tributos realizado com sucesso!")
    print(f"Status: {response.status_code}")
    print(f"Arquivo gerado: {output_file}")
else:
    print(f"Erro na requisicao: {response.status_code}")
    print(f"Resposta: {response.text}")
    exit(1)`;jsonExample=`{
    "id": "507f1f77bcf86cd799439011",
    "versao": "1.0.0", 
    "dataHoraEmissao": "2027-01-01T03:00:00-03:00",
    "municipio": 4314902,
    "uf": "RS",
    "itens": [
        {
            "numero": 1,
            "ncm": "24021000",
            "quantidade": 222,
            "unidade": "VN", 
            "cst": "550",
            "baseCalculo": 1111,
            "cClassTrib": "550020",
            "tributacaoRegular": {
                "cst": "200",
                "cClassTrib": "200032"
            },
            "impostoSeletivo": {
                "cst": "000",
                "baseCalculo": 1111,
                "cClassTrib": "000001",
                "unidade": "VN",
                "quantidade": 222,
                "impostoInformado": 0
            }
        }
    ]
}`;pythonCode2=`import requests
import json
import os

# Determina caminhos relativos ao script
script_dir = os.path.dirname(os.path.abspath(__file__))
base_dir = os.path.dirname(script_dir)
output_dir = os.path.join(base_dir, 'output')

url = "http://localhost:8080/api/calculadora/xml/generate"

# Carrega resultado do c\xE1lculo anterior
input_file = os.path.join(output_dir, 'saida-regime-geral.json')
with open(input_file, 'r', encoding='utf-8') as file:
    json_data = json.load(file)

# Define o tipo de documento (NFe por padr\xE3o)
params = {
    'tipo': 'NFe'
}

try:
    # Gera XML a partir do c\xE1lculo
    response = requests.post(
        url, 
        json=json_data, 
        params=params,
        headers={
            'Content-Type': 'application/json',
            'Accept': 'application/xml'
        }
    )
    
    if response.status_code == 200:
        # Salva XML gerado
        output_file = os.path.join(output_dir, 'saida-gerar-xml.xml')
        with open(output_file, 'w', encoding='utf-8') as file:
            file.write(response.text)
        print("XML gerado com sucesso!")
        print(f"Arquivo gerado: {output_file}")
    else:
        print(f"Erro na requisicao: {response.status_code}")
        print(f"Resposta: {response.text}")
        exit(1)
        
except requests.exceptions.RequestException as e:
    print(f"Erro de conexao: {e}")
    exit(1)`;pythonCode3=`import requests
import os

# Determina caminhos relativos ao script
script_dir = os.path.dirname(os.path.abspath(__file__))
base_dir = os.path.dirname(script_dir)
output_dir = os.path.join(base_dir, 'output')

url = "http://localhost:8080/api/calculadora/xml/validate"

# Carrega XML gerado anteriormente
input_file = os.path.join(output_dir, 'saida-gerar-xml.xml')
with open(input_file, 'r', encoding='utf-8') as file:
    xml_content = file.read()

# Define tipo e subtipo do documento
params = {
    'tipo': 'nfe',
    'subtipo': 'grupo'
}

try:
    response = requests.post(
        url, 
        data=xml_content, 
        params=params,
        headers={'Content-Type': 'application/xml'}
    )
    
    if response.status_code == 200:
        print("XML valido!")
        print(f"Resposta: {response.text}")
    else:
        print(f"XML invalido: {response.status_code}")
        print(f"Erros: {response.text}")
        exit(1)
        
except requests.exceptions.RequestException as e:
    print(f"Erro de conexao: {e}")
    exit(1)`;pythonCode4=`import xml.etree.ElementTree as ET
import re
import os

script_dir = os.path.dirname(os.path.abspath(__file__))
base_dir = os.path.dirname(script_dir)
input_dir = os.path.join(base_dir, 'input')
output_dir = os.path.join(base_dir, 'output')

def inject_xml_content(source_file, target_file, output_file):
    """
    Injeta o conte\xFAdo RTC no XML da NFe em posi\xE7\xF5es espec\xEDficas usando regex
    """
    
    # Namespace da NFe
    NS = 'http://www.portalfiscal.inf.br/nfe'
    
    # L\xEA os arquivos
    with open(source_file, 'r', encoding='utf-8') as f:
        source_content = f.read()
    
    with open(target_file, 'r', encoding='utf-8') as f:
        target_content = f.read()
    
    # Detecta indenta\xE7\xE3o do XML de destino
    imposto_match = re.search(r'^(\\s*)<imposto>', target_content, re.MULTILINE)
    total_match = re.search(r'^(\\s*)<total>', target_content, re.MULTILINE)
    
    if not imposto_match or not total_match:
        print("ERRO: Nao foi possivel detectar indentacao")
        return False
    
    imposto_indent = len(imposto_match.group(1))
    total_indent = len(total_match.group(1))
    
    # Parse do XML fonte para extrair elementos
    source_root = ET.fromstring(source_content)
    
    # Extrai elementos do XML fonte (com namespace)
    source_det_imposto = source_root.find(f'.//{{{NS}}}det[@nItem="1"]/{{{NS}}}imposto')
    source_total = source_root.find(f'.//{{{NS}}}total')
    
    if not source_det_imposto or not source_total:
        print("ERRO: Elementos fonte nao encontrados")
        return False
    
    # Extrai IS e IBSCBS
    is_element = source_det_imposto.find(f'{{{NS}}}IS')
    ibscbs_element = source_det_imposto.find(f'{{{NS}}}IBSCBS')
    
    # Extrai ISTot e IBSCBSTot
    istot_element = source_total.find(f'{{{NS}}}ISTot')
    ibscbstot_element = source_total.find(f'{{{NS}}}IBSCBSTot')
    
    def element_to_xml_string(element, indent_spaces=10):
        """Converte elemento XML para string preservando estrutura"""
        if element is None:
            return ""
        
        xml_str = ET.tostring(element, encoding='unicode')
        
        # Remove declara\xE7\xF5es de namespace e prefixos
        xml_str = xml_str.replace(f' xmlns="{NS}"', '')
        xml_str = re.sub(r'<ns\\d+:', '<', xml_str)
        xml_str = re.sub(r'</ns\\d+:', '</', xml_str)
        xml_str = re.sub(r' xmlns:ns\\d+="[^"]*"', '', xml_str)
        
        # Formata linha por linha
        from xml.dom import minidom
        
        try:
            dom = minidom.parseString(xml_str)
            pretty = dom.toprettyxml(indent="  ")
            lines = [line for line in pretty.split('\\n') if line.strip() and not line.strip().startswith('<?xml')]
            
            # Adiciona indenta\xE7\xE3o base
            base_indent = ' ' * indent_spaces
            indented = [base_indent + line for line in lines]
            
            return '\\n'.join(indented)
        except:
            lines = xml_str.split('\\n')
            base_indent = ' ' * indent_spaces
            return '\\n'.join([base_indent + line for line in lines if line.strip()])
    
    # Converte elementos para strings
    is_xml = element_to_xml_string(is_element, indent_spaces=imposto_indent + 2)
    ibscbs_xml = element_to_xml_string(ibscbs_element, indent_spaces=imposto_indent + 2)
    istot_xml = element_to_xml_string(istot_element, indent_spaces=total_indent + 2)
    ibscbstot_xml = element_to_xml_string(ibscbstot_element, indent_spaces=total_indent + 2)
    
    # 1. Injeta IS e IBSCBS ao final de <imposto>
    imposto_pattern = r'(\\s*)(</imposto>)'
    
    if is_xml or ibscbs_xml:
        blocks_to_inject = []
        if is_xml:
            blocks_to_inject.append(is_xml)
        if ibscbs_xml:
            blocks_to_inject.append(ibscbs_xml)
        
        replacement = '\\n' + '\\n'.join(blocks_to_inject) + r'\\1\\2'
        target_content = re.sub(imposto_pattern, replacement, target_content, count=1)
    
    # 2. Injeta ISTot e IBSCBSTot ao final de <total>
    total_pattern = r'(\\s*)(<vNFTot>)'
    total_match = re.search(total_pattern, target_content)
    
    if not total_match:
        total_pattern = r'(\\s*)(</total>)'
    
    if istot_xml or ibscbstot_xml:
        blocks_to_inject = []
        if istot_xml:
            blocks_to_inject.append(istot_xml)
        if ibscbstot_xml:
            blocks_to_inject.append(ibscbstot_xml)
        
        replacement = '\\n' + '\\n'.join(blocks_to_inject) + r'\\1\\2'
        target_content = re.sub(total_pattern, replacement, target_content, count=1)
    
    # Salva o arquivo
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(target_content)
    
    return True

# Executa inje\xE7\xE3o
success = inject_xml_content(
    os.path.join(output_dir, 'saida-gerar-xml.xml'),
    os.path.join(input_dir, 'nfe-sem-rtc.xml'),
    os.path.join(output_dir, 'nfe-com-rtc.xml')
)

if success:
    print("\\nXML da RTC injetado na NFe com sucesso!")
else:
    print("\\nFalha ao injetar XML da RTC")
    exit(1)`;bashCommands=`cd integracao-erp/

# 1. Calcular tributos
python3 scripts/1-regime-geral.py

# 2. Gerar XML
python3 scripts/2-gerar-xml.py

# 3. Validar XML (opcional)
python3 scripts/3-validar-grupo-xml.py

# 4. Injetar na NFe
python3 scripts/4-injetar-xml.py`;bashAutomated=`cd integracao-erp/run/

# Linux/Mac
chmod +x executar-exemplo.sh
./executar-exemplo.sh

# Windows
executar-exemplo.bat`;folderStructure=`integracao-erp/
\u251C\u2500\u2500 README.md                    # Documenta\xE7\xE3o completa
\u251C\u2500\u2500 requirements.txt             # Depend\xEAncias Python
\u251C\u2500\u2500 scripts/                     # Scripts Python de integra\xE7\xE3o
\u2502   \u251C\u2500\u2500 1-regime-geral.py       # Calcula tributos RTC
\u2502   \u251C\u2500\u2500 2-gerar-xml.py          # Gera XML com grupos RTC
\u2502   \u251C\u2500\u2500 3-validar-grupo-xml.py  # Valida XML gerado
\u2502   \u2514\u2500\u2500 4-injetar-xml.py        # Injeta RTC na NFe
\u251C\u2500\u2500 input/                       # Arquivos de entrada
\u2502   \u251C\u2500\u2500 entrada-regime-geral.json
\u2502   \u2514\u2500\u2500 nfe-sem-rtc.xml
\u251C\u2500\u2500 output/                      # Arquivos gerados
\u2502   \u251C\u2500\u2500 saida-regime-geral.json
\u2502   \u251C\u2500\u2500 saida-gerar-xml.xml
\u2502   \u2514\u2500\u2500 nfe-com-rtc.xml
\u2514\u2500\u2500 run/                         # Scripts de execu\xE7\xE3o
    \u251C\u2500\u2500 executar-exemplo.sh     # Linux/Mac
    \u2514\u2500\u2500 executar-exemplo.bat    # Windows`;pythonErpAdapter=`# Exemplo: converter dados do ERP para formato RTC
def preparar_entrada_rtc(pedido_erp):
    return {
        "id": pedido_erp.numero,
        "versao": "1.0.0",
        "dataHoraEmissao": pedido_erp.data_emissao.isoformat() + "Z",
        "municipio": pedido_erp.municipio_codigo,
        "uf": pedido_erp.uf,
        "itens": [
            {
                "numero": item.sequencia,
                "ncm": item.ncm,
                "quantidade": item.quantidade,
                "unidade": item.unidade,
                "cst": item.cst,
                "baseCalculo": item.valor_total,
                "cClassTrib": item.classificacao_tributaria,
                # ... outros campos
            } for item in pedido_erp.itens
        ]
    }`;pythonNfeIntegration=`def gerar_nfe_com_rtc(pedido_erp):
    # 1. Preparar dados
    entrada_rtc = preparar_entrada_rtc(pedido_erp)
    
    # 2. Calcular RTC
    roc = calcular_tributos_rtc(entrada_rtc)
    
    # 3. Gerar XML RTC
    xml_rtc = gerar_xml_rtc(roc)
    
    # 4. Gerar NFe base
    nfe_base = gerar_nfe_base(pedido_erp)
    
    # 5. Injetar RTC na NFe
    nfe_final = injetar_rtc_na_nfe(xml_rtc, nfe_base)
    
    return nfe_final`;pythonErrorHandling=`def calcular_com_retry(entrada_rtc, max_tentativas=3):
    for tentativa in range(max_tentativas):
        try:
            response = requests.post(
                "http://localhost:8080/api/calculadora/regime-geral",
                json=entrada_rtc,
                headers={'Content-Type': 'application/json'},
                timeout=30
            )
            
            if response.status_code == 200:
                return response.json()
            else:
                print(f"Erro {response.status_code}: {response.text}")
                
        except requests.exceptions.RequestException as e:
            print(f"Tentativa {tentativa + 1} falhou: {e}")
            if tentativa < max_tentativas - 1:
                time.sleep(2 ** tentativa)  # Backoff exponencial
    
    raise Exception("Falha ap\xF3s todas as tentativas")`;static ɵfac=function(r){return new(r||o)(Lr(N$1),Lr(Q),Lr(Sr))};static ɵcmp=AI({type:o,selectors:[[`guia-integracao`]],decls:554,vars:14,consts:[[`resultadoGrid4`,``],[`resultadoGrid8`,``],[`resultadoGrid12`,``],[1,`rtc-grid`],[1,`rtc-grid-item-12`],[3,`titulo`,`descricao`],[1,`guia-info-box`],[1,`guia-toc`],[3,`click`],[`id`,`estrutura`],[1,`rtc-titulo-forte`,`rtc-margin-bottom-20`],[1,`guia-highlight-box`],[1,`language-bash`],[1,`guia-flow-list`],[1,`rtc-margin-bottom-20`],[`id`,`fluxo`],[`id`,`passo1`],[1,`rtc-elevacao-1`,`rtc-padding-10`,`rtc-margin-bottom-20`,`guia-step`],[1,`language-python`],[1,`language-json`],[`id`,`passo2`],[`id`,`passo3`],[`id`,`passo4`],[`id`,`execucao`],[1,`guia-file-structure`],[`id`,`adaptacao`],[`id`,`endpoints`],[4,`ngTemplateOutlet`]],template:function(r,n){r&1&&(_i(0,`div`,3)(1,`div`,4),Kp(2,`my-title`,5),zc()(),_i(3,`div`,6)(4,`h4`),KD(5,`Objetivo`),zc(),_i(6,`p`),KD(7,`Este guia demonstra como integrar um sistema ERP com a `),_i(8,`strong`),KD(9,`Calculadora da Reforma Tributária do Consumo`),zc(),KD(10,` usando os scripts Python fornecidos no arquivo `),_i(11,`code`),KD(12,`integracao-erp.zip`),zc(),KD(13,`.`),zc()(),_i(14,`div`,7)(15,`h3`),KD(16,`Índice`),zc(),_i(17,`ul`)(18,`li`)(19,`a`,8),rh(`click`,function(){return n.scrollToSection(`estrutura`)}),KD(20,`Estrutura de Pastas`),zc()(),_i(21,`li`)(22,`a`,8),rh(`click`,function(){return n.scrollToSection(`fluxo`)}),KD(23,`Fluxo Completo de Integração`),zc()(),_i(24,`li`)(25,`a`,8),rh(`click`,function(){return n.scrollToSection(`passo1`)}),KD(26,`Passo 1: Calcular Tributos da RTC`),zc()(),_i(27,`li`)(28,`a`,8),rh(`click`,function(){return n.scrollToSection(`passo2`)}),KD(29,`Passo 2: Gerar XML dos Grupos de Tributação da RTC`),zc()(),_i(30,`li`)(31,`a`,8),rh(`click`,function(){return n.scrollToSection(`passo3`)}),KD(32,`Passo 3: Validar XML Gerado`),zc()(),_i(33,`li`)(34,`a`,8),rh(`click`,function(){return n.scrollToSection(`passo4`)}),KD(35,`Passo 4: Injetar XML no Documento Fiscal Eletrônico`),zc()(),_i(36,`li`)(37,`a`,8),rh(`click`,function(){return n.scrollToSection(`execucao`)}),KD(38,`Executando Todo o Fluxo`),zc()(),_i(39,`li`)(40,`a`,8),rh(`click`,function(){return n.scrollToSection(`adaptacao`)}),KD(41,`Adaptando para seu ERP`),zc()(),_i(42,`li`)(43,`a`,8),rh(`click`,function(){return n.scrollToSection(`endpoints`)}),KD(44,`Endpoints da API Utilizados`),zc()()()(),_i(45,`section`,9)(46,`div`,10),KD(47,` Estrutura de Pastas `),zc(),_i(48,`div`,11)(49,`p`),KD(50,`Os scripts estão organizados na pasta `),_i(51,`code`),KD(52,`integracao-erp/`),zc(),KD(53,` com a seguinte estrutura:`),zc()(),_i(54,`pre`)(55,`code`,12),KD(56),zc()(),_i(57,`div`,13)(58,`h4`),KD(59,`Descrição dos diretórios:`),zc(),_i(60,`ul`)(61,`li`)(62,`strong`),KD(63,`scripts/`),zc(),KD(64,` - Contém os 4 scripts Python`),zc(),_i(65,`li`)(66,`strong`),KD(67,`input/`),zc(),KD(68,` - Arquivos de entrada (JSON e XML sem RTC)`),zc(),_i(69,`li`)(70,`strong`),KD(71,`output/`),zc(),KD(72,` - Arquivos gerados durante o processo`),zc(),_i(73,`li`)(74,`strong`),KD(75,`run/`),zc(),KD(76,` - Scripts shell para execução automatizada`),zc()()()(),Kp(77,`hr`,14),_i(78,`section`,15)(79,`div`,10),KD(80,` Fluxo Completo de Integração `),zc(),_i(81,`div`,13)(82,`p`)(83,`strong`),KD(84,`O processo de integração segue 4 passos principais:`),zc()(),_i(85,`ol`)(86,`li`)(87,`strong`),KD(88,`Calcular tributos`),zc(),KD(89,` → `),_i(90,`code`),KD(91,`scripts/1-regime-geral.py`),zc()(),_i(92,`li`)(93,`strong`),KD(94,`Gerar XML`),zc(),KD(95,` → `),_i(96,`code`),KD(97,`scripts/2-gerar-xml.py`),zc()(),_i(98,`li`)(99,`strong`),KD(100,`Validar XML`),zc(),KD(101,` → `),_i(102,`code`),KD(103,`scripts/3-validar-grupo-xml.py`),zc()(),_i(104,`li`)(105,`strong`),KD(106,`Injetar na NFe`),zc(),KD(107,` → `),_i(108,`code`),KD(109,`scripts/4-injetar-xml.py`),zc()()()()(),Kp(110,`hr`,14),_i(111,`section`,16)(112,`div`,17)(113,`h2`),KD(114,`Passo 1: Calcular Tributos da RTC`),zc(),_i(115,`h3`),KD(116,`Script: `),_i(117,`code`),KD(118,`1-regime-geral.py`),zc()(),_i(119,`pre`)(120,`code`,18),KD(121),zc()(),_i(122,`h3`),KD(123,`Arquivo de Entrada: `),_i(124,`code`),KD(125,`entrada-regime-geral.json`),zc()(),_i(126,`pre`)(127,`code`,19),KD(128),zc()(),_i(129,`div`,11)(130,`h4`),KD(131,`O que acontece:`),zc(),_i(132,`ul`)(133,`li`),KD(134,`Lê o arquivo `),_i(135,`code`),KD(136,`input/entrada-regime-geral.json`),zc(),KD(137,` com os dados da operação`),zc(),_i(138,`li`),KD(139,`Envia para a API da calculadora em `),_i(140,`code`),KD(141,`/api/calculadora/regime-geral`),zc()(),_i(142,`li`),KD(143,`Calcula `),_i(144,`strong`),KD(145,`CBS`),zc(),KD(146,`, `),_i(147,`strong`),KD(148,`IBS`),zc(),KD(149,` e `),_i(150,`strong`),KD(151,`IS`),zc()(),_i(152,`li`),KD(153,`Salva o resultado em `),_i(154,`code`),KD(155,`output/saida-regime-geral.json`),zc()(),_i(156,`li`),KD(157,`Usa caminhos relativos para funcionar de qualquer lugar`),zc()()()()(),_i(158,`section`,20)(159,`div`,17)(160,`h2`),KD(161,`Passo 2: Gerar XML dos Grupos de Tributação da RTC`),zc(),_i(162,`h3`),KD(163,`Script: `),_i(164,`code`),KD(165,`2-gerar-xml.py`),zc()(),_i(166,`pre`)(167,`code`,18),KD(168),zc()(),_i(169,`div`,11)(170,`h4`),KD(171,`O que acontece:`),zc(),_i(172,`ul`)(173,`li`),KD(174,`Lê o resultado do cálculo de `),_i(175,`code`),KD(176,`output/saida-regime-geral.json`),zc()(),_i(177,`li`),KD(178,`Converte resultado do cálculo em `),_i(179,`strong`),KD(180,`XML estruturado`),zc()(),_i(181,`li`),KD(182,`Endpoint: `),_i(183,`code`),KD(184,`POST /api/calculadora/xml/generate?tipo=nfe`),zc()(),_i(185,`li`),KD(186,`XML contém grupos `),_i(187,`code`),KD(188,`<IS>`),zc(),KD(189,`, `),_i(190,`code`),KD(191,`<IBSCBS>`),zc(),KD(192,`, `),_i(193,`code`),KD(194,`<ISTot>`),zc(),KD(195,`, `),_i(196,`code`),KD(197,`<IBSCBSTot>`),zc()(),_i(198,`li`),KD(199,`Salva em `),_i(200,`code`),KD(201,`output/saida-gerar-xml.xml`),zc()()()()()(),_i(202,`section`,21)(203,`div`,17)(204,`h2`),KD(205,`Passo 3: Validar XML Gerado`),zc(),_i(206,`h3`),KD(207,`Script: `),_i(208,`code`),KD(209,`3-validar-grupo-xml.py`),zc()(),_i(210,`pre`)(211,`code`,18),KD(212),zc()(),_i(213,`div`,11)(214,`h4`),KD(215,`O que acontece:`),zc(),_i(216,`ul`)(217,`li`),KD(218,`Lê o XML gerado de `),_i(219,`code`),KD(220,`output/saida-gerar-xml.xml`),zc()(),_i(221,`li`),KD(222,`Valida se XML está `),_i(223,`strong`),KD(224,`estruturalmente correto`),zc()(),_i(225,`li`),KD(226,`Endpoint: `),_i(227,`code`),KD(228,`POST /api/calculadora/xml/validate?tipo=nfe&subtipo=grupo`),zc()(),_i(229,`li`),KD(230,`Verifica regras de negócio da RTC`),zc(),_i(231,`li`),KD(232,`Retorna mensagem de sucesso ou lista de erros`),zc()()()()(),_i(233,`section`,22)(234,`div`,17)(235,`h2`),KD(236,`Passo 4: Injetar XML no Documento Fiscal Eletrônico`),zc(),_i(237,`h3`),KD(238,`Script: `),_i(239,`code`),KD(240,`4-injetar-xml.py`),zc()(),_i(241,`pre`)(242,`code`,18),KD(243),zc()(),_i(244,`div`,11)(245,`h4`),KD(246,`O que acontece:`),zc(),_i(247,`ul`)(248,`li`),KD(249,`Lê XML gerado da calculadora de `),_i(250,`code`),KD(251,`output/saida-gerar-xml.xml`),zc()(),_i(252,`li`),KD(253,`Lê NFe sem RTC de `),_i(254,`code`),KD(255,`input/nfe-sem-rtc.xml`),zc()(),_i(256,`li`)(257,`strong`),KD(258,`Extrai`),zc(),KD(259,` grupos de tributação da RTC do XML da Calculadora`),zc(),_i(260,`li`)(261,`strong`),KD(262,`Injeta`),zc(),KD(263,` nos locais corretos do Documento Fiscal Eletrônico: `),_i(264,`ul`)(265,`li`)(266,`code`),KD(267,`<IS>`),zc(),KD(268,` e `),_i(269,`code`),KD(270,`<IBSCBS>`),zc(),KD(271,` dentro de `),_i(272,`code`),KD(273,`<imposto>`),zc(),KD(274,` do item`),zc(),_i(275,`li`)(276,`code`),KD(277,`<ISTot>`),zc(),KD(278,` e `),_i(279,`code`),KD(280,`<IBSCBSTot>`),zc(),KD(281,` dentro de `),_i(282,`code`),KD(283,`<total>`),zc()()()(),_i(284,`li`),KD(285,`Detecta automaticamente a indentação do XML de destino`),zc(),_i(286,`li`)(287,`strong`),KD(288,`Gera`),zc(),KD(289,` NFe completa em `),_i(290,`code`),KD(291,`output/nfe-com-rtc.xml`),zc()()()()()(),Kp(292,`hr`,14),_i(293,`section`,23)(294,`div`,10),KD(295,` Executando Todo o Fluxo `),zc(),_i(296,`h3`),KD(297,`Pré-requisitos`),zc(),_i(298,`div`,11)(299,`ul`)(300,`li`),KD(301,`Python 3.7 ou superior instalado`),zc(),_i(302,`li`),KD(303,`API da Calculadora RTC rodando em `),_i(304,`code`),KD(305,`http://localhost:8080`),zc()(),_i(306,`li`),KD(307,`Dependências Python instaladas (via `),_i(308,`code`),KD(309,`pip install -r requirements.txt`),zc(),KD(310,`)`),zc()()(),_i(311,`h3`),KD(312,`Método 1: Scripts Individuais`),zc(),_i(313,`pre`)(314,`code`,12),KD(315),zc()(),_i(316,`h3`),KD(317,`Método 2: Script Automatizado (Recomendado)`),zc(),_i(318,`pre`)(319,`code`,12),KD(320),zc()(),_i(321,`div`,11)(322,`p`)(323,`strong`),KD(324,`O script automatizado:`),zc()(),_i(325,`ul`)(326,`li`),KD(327,`Verifica se Python está instalado`),zc(),_i(328,`li`),KD(329,`Instala as dependênciasse necessário`),zc(),_i(330,`li`),KD(331,`Executa os 4 passos em sequência`),zc(),_i(332,`li`),KD(333,`Valida cada etapa antes de prosseguir`),zc(),_i(334,`li`),KD(335,`Exibe mensagens de progresso e resultado final`),zc()()(),_i(336,`h3`),KD(337,`Arquivos Importantes`),zc(),_i(338,`div`,24)(339,`strong`),KD(340,`Entrada (pasta `),_i(341,`code`),KD(342,`input/`),zc(),KD(343,`):`),zc(),_i(344,`ul`)(345,`li`)(346,`code`),KD(347,`entrada-regime-geral.json`),zc(),KD(348,` - Dados da operação de consumo`),zc(),_i(349,`li`)(350,`code`),KD(351,`nfe-sem-rtc.xml`),zc(),KD(352,` - NFe original sem grupos de tributação da RTC`),zc()(),Kp(353,`br`),_i(354,`strong`),KD(355,`Saída (pasta `),_i(356,`code`),KD(357,`output/`),zc(),KD(358,`):`),zc(),_i(359,`ul`)(360,`li`)(361,`code`),KD(362,`saida-regime-geral.json`),zc(),KD(363,` - Resultado do cálculo`),zc(),_i(364,`li`)(365,`code`),KD(366,`saida-gerar-xml.xml`),zc(),KD(367,` - XML com grupos de tributação da RTC`),zc(),_i(368,`li`)(369,`code`),KD(370,`nfe-com-rtc.xml`),zc(),KD(371,` - `),_i(372,`strong`),KD(373,`NFe final com grupos de tributação da RTC`),zc()()()()(),Kp(374,`hr`,14),_i(375,`section`,25)(376,`div`,10),KD(377,` Adaptando para seu ERP `),zc(),_i(378,`h3`),KD(379,`1. Preparar Dados de Entrada`),zc(),_i(380,`pre`)(381,`code`,18),KD(382),zc()(),_i(383,`h3`),KD(384,`2. Integrar com Gerador de NFe`),zc(),_i(385,`pre`)(386,`code`,18),KD(387),zc()(),_i(388,`h3`),KD(389,`3. Tratamento de Erros`),zc(),_i(390,`pre`)(391,`code`,18),KD(392),zc()()(),Kp(393,`hr`,14),_i(394,`section`,26)(395,`div`,10),KD(396,` Endpoints da API Utilizados `),zc(),_i(397,`div`,13)(398,`h3`),KD(399,`Cálculo de Tributos`),zc(),_i(400,`ul`)(401,`li`)(402,`strong`),KD(403,`Endpoint:`),zc(),_i(404,`code`),KD(405,`POST /api/calculadora/regime-geral`),zc()(),_i(406,`li`)(407,`strong`),KD(408,`Content-Type:`),zc(),_i(409,`code`),KD(410,`application/json`),zc()(),_i(411,`li`)(412,`strong`),KD(413,`Entrada:`),zc(),KD(414,` JSON com dados da operação`),zc(),_i(415,`li`)(416,`strong`),KD(417,`Saída:`),zc(),KD(418,` JSON com tributos calculados`),zc()(),_i(419,`h3`),KD(420,`Geração de XML`),zc(),_i(421,`ul`)(422,`li`)(423,`strong`),KD(424,`Endpoint:`),zc(),_i(425,`code`),KD(426,`POST /api/calculadora/xml/generate`),zc()(),_i(427,`li`)(428,`strong`),KD(429,`Parâmetros:`),zc(),_i(430,`code`),KD(431,`tipo`),zc(),KD(432,` (ex: "nfe", "cte")`),zc(),_i(433,`li`)(434,`strong`),KD(435,`Content-Type:`),zc(),_i(436,`code`),KD(437,`application/json`),zc()(),_i(438,`li`)(439,`strong`),KD(440,`Accept:`),zc(),_i(441,`code`),KD(442,`application/xml`),zc()(),_i(443,`li`)(444,`strong`),KD(445,`Entrada:`),zc(),KD(446,` JSON com resultado do cálculo`),zc(),_i(447,`li`)(448,`strong`),KD(449,`Saída:`),zc(),KD(450,` XML com grupos de tributação da RTC`),zc()(),_i(451,`h3`),KD(452,`Validação de XML`),zc(),_i(453,`ul`)(454,`li`)(455,`strong`),KD(456,`Endpoint:`),zc(),_i(457,`code`),KD(458,`POST /api/calculadora/xml/validate`),zc()(),_i(459,`li`)(460,`strong`),KD(461,`Parâmetros:`),zc(),_i(462,`code`),KD(463,`tipo`),zc(),KD(464,` e `),_i(465,`code`),KD(466,`subtipo`),zc(),KD(467,` (ex: tipo="nfe", subtipo="grupo")`),zc(),_i(468,`li`)(469,`strong`),KD(470,`Content-Type:`),zc(),_i(471,`code`),KD(472,`application/xml`),zc()(),_i(473,`li`)(474,`strong`),KD(475,`Entrada:`),zc(),KD(476,` XML para validar`),zc(),_i(477,`li`)(478,`strong`),KD(479,`Saída:`),zc(),KD(480,` Resultado da validação`),zc()()()(),Kp(481,`hr`,14),_i(482,`section`)(483,`div`,10),KD(484,` Vantagens desta Abordagem `),zc(),_i(485,`ul`)(486,`li`)(487,`strong`),KD(488,`Simples`),zc(),Kp(489,`br`),KD(490,` Apenas 4 scripts Python básicos `),zc(),_i(491,`li`)(492,`strong`),KD(493,`Reutilizável`),zc(),Kp(494,`br`),KD(495,` Fácil de adaptar para qualquer ERP `),zc(),_i(496,`li`)(497,`strong`),KD(498,`Completa`),zc(),Kp(499,`br`),KD(500,` Cobre todo ciclo de integração `),zc(),_i(501,`li`)(502,`strong`),KD(503,`Testada`),zc(),Kp(504,`br`),KD(505,` Scripts funcionais e validados `),zc(),_i(506,`li`)(507,`strong`),KD(508,`Padrão`),zc(),Kp(509,`br`),KD(510,` Gera NFe compatível com RTC `),zc()()(),Kp(511,`hr`,14),_i(512,`section`)(513,`div`,10),KD(514,` Próximos Passos `),zc(),_i(515,`div`,13)(516,`ol`)(517,`li`)(518,`strong`),KD(519,`Testar`),zc(),KD(520,` os scripts com seus dados`),zc(),_i(521,`li`)(522,`strong`),KD(523,`Adaptar`),zc(),KD(524,` para estrutura do seu ERP`),zc(),_i(525,`li`)(526,`strong`),KD(527,`Integrar`),zc(),KD(528,` no fluxo de emissão de NFe`),zc(),_i(529,`li`)(530,`strong`),KD(531,`Validar`),zc(),KD(532,` NFe completa no ambiente de homologação`),zc(),_i(533,`li`)(534,`strong`),KD(535,`Implementar`),zc(),KD(536,` em produção`),zc()()(),_i(537,`div`,6)(538,`h4`),KD(539,`Conclusão`),zc(),_i(540,`p`),KD(541,`Com estes scripts você tem uma base sólida para integrar qualquer ERP com a `),_i(542,`strong`),KD(543,`Calculadora da Reforma Tributária do Consumo!`),zc()()()(),_i(544,`div`),tD(545,q,1,1,`ng-container`)(546,N,1,1,`ng-container`)(547,A,1,1,`ng-container`),zc(),Wp(548,F,0,0,`ng-template`,null,0,wT)(550,X,0,0,`ng-template`,null,1,wT)(552,w,0,0,`ng-template`,null,2,wT)),r&2&&(tE(2),Zp(`titulo`,`Guia de Integração da Calculadora com sistemas ERP`)(`descricao`,`Guia prático para integração de sistemas ERP com a Calculadora da Reforma Tributária do Consumo usando Python.`),tE(54),Dh(n.folderStructure),tE(65),Dh(n.pythonCode1),tE(7),Dh(n.jsonExample),tE(40),Dh(n.pythonCode2),tE(44),Dh(n.pythonCode3),tE(31),Dh(n.pythonCode4),tE(72),Dh(n.bashCommands),tE(5),Dh(n.bashAutomated),tE(62),Dh(n.pythonErpAdapter),tE(5),Dh(n.pythonNfeIntegration),tE(5),Dh(n.pythonErrorHandling),tE(153),rD(n.dispositivo==`device-xsmall`?545:n.dispositivo==`device-small`||n.dispositivo==`device-medium`?546:547))},dependencies:[Dn,an,g],styles:[`h1[_ngcontent-%COMP%]{color:#2c3e50;margin-bottom:20px}h2[_ngcontent-%COMP%]{color:#34495e;border-bottom:2px solid #ecf0f1;padding-bottom:10px}h3[_ngcontent-%COMP%]{color:#2c3e50}h4[_ngcontent-%COMP%]{color:#3498db}pre[_ngcontent-%COMP%]{background-color:#fafafa;padding:20px;border:1px solid #e8e8e8;overflow-x:auto;border-radius:6px;margin:20px 0;font-family:Consolas,Monaco,Courier New,monospace;font-size:14px;line-height:1.5;color:#555}code[_ngcontent-%COMP%]{background:#f1f3f4;padding:2px 6px;border-radius:3px;font-family:Consolas,Monaco,Courier New,monospace;font-size:.9em;color:#d73a49}pre[_ngcontent-%COMP%]   code[_ngcontent-%COMP%]{background:transparent;padding:0;color:inherit}ul[_ngcontent-%COMP%]{list-style-type:disc;padding-left:20px}ol[_ngcontent-%COMP%]{padding-left:30px}li[_ngcontent-%COMP%]{margin:8px 0}.guia-step[_ngcontent-%COMP%]{margin:20px 0}.guia-step[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%]{margin-top:0;color:#3498db}.guia-highlight-box[_ngcontent-%COMP%]{background:#fff;border:1px solid #e8e8e8;border-radius:6px;padding:20px;margin:20px 0}.guia-highlight-box[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%]{margin-top:0;color:#2c3e50}.guia-warning-box[_ngcontent-%COMP%]{background:#fff;border:1px solid #e8e8e8;border-left:3px solid #ffc107;border-radius:6px;padding:20px;margin:20px 0}.guia-info-box[_ngcontent-%COMP%]{background:#fff;border:1px solid #e8e8e8;border-radius:6px;padding:20px;margin:20px 0}.guia-info-box[_ngcontent-%COMP%]   h4[_ngcontent-%COMP%]{margin-top:0;color:#2c3e50}.guia-file-structure[_ngcontent-%COMP%]{background:#fafafa;border:1px solid #e8e8e8;border-radius:6px;padding:20px;font-family:Consolas,Monaco,Courier New,monospace;margin:20px 0;white-space:pre-line;color:#555}.guia-advantages[_ngcontent-%COMP%]{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:20px;margin:30px 0}.guia-advantage-item[_ngcontent-%COMP%]{background:#fff;padding:20px;border-radius:8px;border:1px solid #e8e8e8;color:#333;transition:all .2s ease}.guia-advantage-item[_ngcontent-%COMP%]:hover{border-color:#d0d0d0;transform:translateY(-1px);box-shadow:0 2px 8px #00000014}.guia-toc[_ngcontent-%COMP%]{background:#fff;padding:25px;border-radius:8px;margin:25px 0;border:1px solid #e8e8e8}.guia-toc[_ngcontent-%COMP%]   ul[_ngcontent-%COMP%]{list-style-type:none;padding-left:0}.guia-toc[_ngcontent-%COMP%]   li[_ngcontent-%COMP%]{margin:8px 0;padding-left:20px}.guia-toc[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]{text-decoration:none;color:#007bff;cursor:pointer}.guia-toc[_ngcontent-%COMP%]   a[_ngcontent-%COMP%]:hover{text-decoration:underline;color:#0056b3}.guia-flow-list[_ngcontent-%COMP%]{background:#f8f9fa;color:#333;padding:25px;border-radius:8px;margin:25px 0;border:1px solid #e8e8e8}.guia-flow-list[_ngcontent-%COMP%]   ol[_ngcontent-%COMP%]{margin:0;padding-left:30px}.guia-flow-list[_ngcontent-%COMP%]   li[_ngcontent-%COMP%]{margin:10px 0;font-weight:500}@media(max-width:768px){pre[_ngcontent-%COMP%]{font-size:12px}.guia-advantages[_ngcontent-%COMP%]{grid-template-columns:1fr}}`],changeDetection:1})};export{O as GuiaIntegracaoComponent};