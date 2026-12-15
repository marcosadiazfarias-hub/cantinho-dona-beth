# Cantinho da Dona Beth - App Android

Aplicativo Android gerado com Capacitor a partir da aplicação web oficial.

## Pré-requisitos

- Node.js
- Android SDK
- Java JDK

## Sincronizar alterações web

```powershell
npm run sync
```

## Gerar APK de desenvolvimento

```powershell
npm run build:apk
```

O APK será criado em `android/app/build/outputs/apk/debug/app-debug.apk`.

## Testes

```powershell
npm test
npm run test:coverage
npm run test:android
```
