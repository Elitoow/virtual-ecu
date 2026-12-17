# VirtualECU

**Laboratório interativo de ECU virtual com simulação de motor, telemetria ao vivo, mapas de combustível e ignição e áudio procedural.**

VirtualECU é um projeto experimental para navegador do portfólio **Beyond Systems**. Inclui um modelo ilustrativo de motor, saídas virtuais de sensores e atuadores, telemetria, edição de mapas e som procedural opcional.

> Este é um simulador experimental de software. Não é uma ECU real nem firmware automotivo validado. Não foi validado em motor físico, veículo, bancada ou dinamômetro. O modelo físico é simplificado.

## Funcionalidades

- Seis perfis virtuais com nomes públicos generalizados.
- Modelo de motor no navegador com RPM, acelerador, estimativa de MAP/pressão de turbo, temperaturas e saídas virtuais de injeção e ignição.
- Simulador, dashboard e editor Tune integrados pela camada de mensagens PaviBus entre módulos/abas.
- Mapas virtuais de combustível e ignição 16 × 16, persistência local no navegador e gráfico de datalog ao vivo.
- Síntese procedural opcional via Web Audio; nenhum áudio gravado ou dataset externo acompanha o repositório.

Esses recursos descrevem somente o comportamento deste modelo de software. Os mapas e saídas não são calibrações reais nem comandos de hardware.

## Execução local

A aplicação é HTML, CSS, JavaScript e SVG estáticos. Python 3 é necessário somente para o servidor local opcional; o servidor usa a biblioteca padrão e não funciona como backend da aplicação.

No Windows, execute `START-VIRTUALECU.bat` ou `START-VIRTUALECU.ps1`. O launcher usa `127.0.0.1`, prefere a porta 8765 e pode escolher uma porta alternativa disponível. Para parar a instância iniciada por ele, execute `STOP-VIRTUALECU.bat` ou `STOP-VIRTUALECU.ps1`.

No macOS ou Linux:

```sh
python3 server.py start --port 8765 --page lab.html
# Encerra a instância iniciada por este launcher:
python3 server.py stop
```

Abra o endereço local indicado pelo launcher. Não é necessário serviço externo nem baixar áudio.

## GitHub Pages

O site é estático e usa caminhos relativos. Pode ser servido em um subdiretório de repositório, como `/virtual-ecu/`, sem backend Python. O launcher Python serve apenas para execução local. A demonstração publicada está em [GitHub Pages](https://elitoow.github.io/virtual-ecu/).

## Testes

Requisitos: Node.js, Python 3 e Chromium para o Playwright. Na raiz do repositório:

```sh
npm ci
npx playwright install chromium
npm test
```

A suíte inclui testes PaviBus em Node.js, testes do launcher em Python e testes de navegador no Chromium. O CI também executa verificações unitárias e do launcher em Linux e Windows. Os testes verificam comportamento de software, não precisão física, compatibilidade com ECU ou segurança.

## Arquitetura

Consulte [arquitetura](docs/ARCHITECTURE.md), [guia de testes](docs/TESTING.md), [proveniência](docs/PROVENANCE.md) e [relatório de regressão PaviBus](docs/PAVIBUS_REGRESSION.md). O nome histórico recuperado do projeto era **PAVI Virtual ECU Lab**.

## Limitações conhecidas

- Simulador experimental, não uma ECU real nem firmware automotivo validado.
- Sem validação em motor físico, veículo, dinamômetro ou ECU de hardware. O modelo é simplificado.
- Os mapas de combustível e ignição afetam apenas o modelo de software.
- As configurações Tune ficam no `localStorage` da origem do navegador atual; não são sincronizadas nem copiadas.
- O datalog é exibido em gráfico e fica em memória; exportação CSV não está implementada.
- O áudio procedural exige interação do usuário e suporte a Web Audio. Os testes automatizados verificam inicialização, não a qualidade sonora percebida.
- A candidata pública não declara equivalência com Calibra Studio nem integração com EngineLogic Lab.

## Proveniência, IA e licença

O proprietário informa que o projeto histórico foi desenvolvido predominantemente pelo Codex sob sua orientação. O material de recuperação disponível não estabelece o histórico completo de autoria linha a linha. O uso de IA não elimina direitos de terceiros. A candidata pública exclui a ponte e o downloader do dataset histórico, os dados do dataset, áudios baixados, catálogo/downloader de amostras e mídia de terceiros sem autorização esclarecida. Consulte [proveniência e escopo](docs/PROVENANCE.md).

A licença MIT se aplica ao material da candidata cuja redistribuição foi revisada e autorizada pelo proprietário; ela não concede direitos sobre materiais de terceiros excluídos.

## Histórico do projeto

- **Publicação:** repositório criado em 2026-11-30.
- **Linha de origem:** O projeto público deriva do PAVI Virtual ECU Lab recuperado (reportado desde julho de 2026, data não verificada). Não existe histórico Git de origem para ele.
- **Último push verificado:** 2026-12-16. Estado: experimental.
- **Desenvolvimento e uso de IA:** A maior parte do código foi gerada com assistentes de IA (incluindo Codex, ChatGPT e Claude) sob a direção do autor; algumas partes foram escritas pelo autor. Não se reivindica autoria linha a linha. Contribuição do autor: requisitos, direção técnica, conhecimento do domínio, testes, avaliação de qualidade, integração e decisões.
- **Limites:** Experimental; limitações e resultados negativos estão documentados.

## Licença

MIT. Consulte [LICENSE](LICENSE).

## English

[Read the English README](README.md).
