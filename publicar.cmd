@echo off
rem Publica la app en https://mapa-berisso.pages.dev
cd /d "%~dp0"
if exist .publicar rmdir /s /q .publicar
mkdir .publicar
copy /y index.html .publicar\ >nul
copy /y sw.js .publicar\ >nul
copy /y manifest.json .publicar\ >nul
copy /y icono.svg .publicar\ >nul
npx --yes wrangler pages deploy .publicar --project-name mapa-berisso --branch main --commit-dirty=true
