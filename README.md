# 🚗 Localizador de Carros

Procura anúncios de carros em vários sites, guarda tudo no MongoDB e te avisa por e-mail quando
aparece **anúncio novo** ou quando **o preço de um anúncio cai**.

| Site | Situação |
|------|----------|
| OLX | ⚠️ bloqueia navegador automatizado (HTTP 403), inclusive no PC; o leitor fica no código caso isso mude |
| Mobiauto | ✅ busca por cidade (já inclui as vizinhas) |
| Chaves na Mão | ✅ busca por cidade |
| UsadosBR | ✅ busca por cidade |
| SóCarrão | ✅ regional (Londrina e norte do PR) |
| Veículos Maringá | ✅ regional (lojas de Maringá) |
| Localiza Seminovos | ⚠️ bloqueia navegador automatizado (HTTP 403) |
| FeiraCar | ↪️ redireciona para o SóCarrão |
| Classificados Maringa.com | ⚠️ regional (PR), mas bloqueia navegador automatizado (HTTP 403) |
| Webmotors | ❌ bloqueia navegador automatizado (PerimeterX) |
| iCarros | ❌ não tem mais classificados, só catálogo |
| Facebook Marketplace | ❌ exige login |

## Como funciona

1. Você cadastra **buscas** (modelos, estado, cidades, ano, preço, km, palavras no título).
2. `npm run coletar` abre um Chromium escondido, passa pelas primeiras páginas de cada site
   (mais recentes primeiro), filtra os anúncios e salva no MongoDB com histórico de preço.
3. Anúncios novos e baixas de preço viram alertas e vão num único e-mail.
4. O Agendador de Tarefas do Windows roda a coleta a cada 15 minutos, e cada busca só é verificada
   quando passa o intervalo dela ("verificar a cada", configurável na tela; padrão 60 min).

A primeira coleta de cada busca só grava o que já existe (sem e-mail), para não chegar uma
enxurrada de alertas. Daí em diante você só recebe o que for novidade.

## Instalação (Windows)

Pré-requisitos: [Node.js 20+](https://nodejs.org) e um MongoDB — o mais simples é um cluster
grátis no [MongoDB Atlas](https://www.mongodb.com/atlas) (ou o MongoDB Community instalado local).

```powershell
git clone https://github.com/saitytecnologia/localizador-carros.git
cd localizador-carros
npm install                 # também baixa o Chromium do Playwright
copy .env.example .env      # preencha MONGODB_URI e os dados de e-mail
copy buscas.example.json buscas.json   # edite com os carros que você quer
npm run buscas:importar
npm run email:teste         # confere se o e-mail chega
npm run coletar             # primeira coleta
powershell -ExecutionPolicy Bypass -File scripts\agendar-windows.ps1
```

### E-mail pelo Gmail

Ative a verificação em duas etapas e crie uma **senha de app** em
<https://myaccount.google.com/apppasswords>. Use essa senha em `SMTP_PASS`.

## Tela de anúncios e buscas

```powershell
npm run web:instalar   # só na primeira vez
npm run web            # abre em http://localhost:3000
```

- **Anúncios**: filtra por busca, texto, preço, ano, km e site; ordena por mais recentes,
  menor preço, menor km ou maior queda de preço; mostra o histórico de preço de cada anúncio.
- **Minhas buscas**: cria, edita, pausa e exclui buscas direto pela tela (sem mexer em JSON).

A tela usa o mesmo `.env` da raiz. Se o banco for o MongoDB Atlas, dá para publicar a pasta
`web/` na Vercel e acessar pelo celular.

## Buscas (pelo arquivo)

```jsonc
{
  "id": "onix-sp",                     // identificador (minúsculas e hífen)
  "nome": "Onix ou HB20 no norte do PR",
  "veiculos": [{ "marca": "chevrolet", "modelo": "onix" }, { "marca": "hyundai", "modelo": "hb20" }],
  "estado": "pr",
  "cidades": ["Maringá", "Londrina"],   // buscadas uma a uma; vazio = estado inteiro
  "regiao": ["Sarandi", "Cambé"],        // vizinhas aceitas no filtro, sem busca própria
  "anoMin": 2019, "anoMax": 2024,
  "precoMin": 30000, "precoMax": 70000,
  "kmMax": 80000,
  "palavras": ["automático"],           // todas precisam aparecer no título
  "fontes": ["mobiauto", "chavesnamao", "socarrao", "usadosbr", "veiculosmaringa"],
  "ativa": true,
  "intervaloMin": 60                   // verificar a cada 60 minutos
}
```

Depois de editar `buscas.json`, rode `npm run buscas:importar` de novo. `npm run buscas:listar`
mostra quantos anúncios cada busca já juntou.

## Comandos

| Comando | O que faz |
|---------|-----------|
| `npm run coletar` | coleta as buscas que estão na hora e envia os alertas pendentes |
| `npm run coletar -- --todas` | coleta todas as buscas ativas agora, ignorando o intervalo |
| `npm run buscas:importar [arquivo]` | grava/atualiza as buscas no banco |
| `npm run buscas:listar` | lista as buscas e a última coleta |
| `npm run email:teste` | manda um e-mail de teste |
| `npm run web` | abre a tela em http://localhost:3000 |
| `npm test` | testes (leitores dos sites, filtros, banco e e-mail) |

Para ver o navegador trabalhando, coloque `HEADLESS=false` no `.env`.

### Sites que bloqueiam coleta automática

OLX, Classificados Maringa.com e Localiza Seminovos respondem HTTP 403 para navegador automatizado (proteção
antirrobô). O projeto não tenta contornar isso: deixe esses sites desmarcados na busca e use os
alertas do próprio site (na OLX, "Salvar busca" com notificação).

## Adicionar um site

Crie `src/sources/<site>.ts` implementando a interface `Coletor` (`url()` e `extrair()`),
registre em `src/sources/index.ts` e adicione o nome em `FONTES` (`src/types.ts`).

## Estrutura

```
src/
  collect.ts        # coleta: percorre buscas, fontes e páginas
  sources/          # um leitor por site (olx, mobiauto, chavesnamao, maringacom, socarrao, usadosbr, veiculosmaringa, localiza)
  filtros.ts        # confere ano, preço, km, cidade, palavras
  db.ts             # MongoDB: anúncios, histórico de preço, alertas
  notificar.ts      # monta e envia o e-mail
scripts/            # agendamento no Windows
web/                # tela em Next.js (anúncios e buscas)
```

Uso pessoal: respeite os termos de uso dos sites e mantenha intervalos razoáveis entre coletas.
