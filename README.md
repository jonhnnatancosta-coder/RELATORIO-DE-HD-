# 📋 Relatório HD · UTI

App para gerar o relatório diário de hemodiálise, com cadastro de pacientes,
programação semanal e sessão do dia.

## ⚠️ Privacidade (LGPD)
- **Nunca** suba dados de pacientes para o GitHub (nomes, leitos, exames).
- O `.gitignore` já bloqueia `pacientes*.json`, `backup*.json` e `.xlsx`.
- Os pacientes ficam salvos **só no navegador do seu aparelho** (localStorage).
- Faça backup de vez em quando: aba **Pacientes → Exportar** e guarde fora do GitHub.

## Rodar no computador
```
npm install
npm run dev
```

## Publicar no GitHub Pages
1. Crie um repositório no GitHub (de preferência **privado** para o código).
2. Envie todos os arquivos deste projeto.
3. Em **Settings → Pages → Source**, escolha **GitHub Actions**.
4. A cada envio na branch `main`, o app é publicado sozinho.
5. O link fica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

> Atenção: GitHub Pages em repositório privado exige plano pago.
> No plano gratuito, o site publicado é público (o código, não os dados dos pacientes).

## Usar no celular
Abra o link no navegador → menu → **Adicionar à tela inicial**.

## Observação
Os dados ficam por aparelho/navegador. Trocar de celular ou limpar o navegador
apaga os pacientes: por isso use **Exportar** como backup.
