name: Build Manarat Al-Jouab APK

on:
  workflow_dispatch:
  push:
    branches: [ main ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'
      - name: Prepare and build web
        run: |
          npm install --no-audit --no-fund --legacy-peer-deps
          mkdir -p src
          for f in *.tsx *.ts *.css; do
            [ -f "$f" ] && [ "$f" != "vite.config.ts" ] && [ "$f" != "vite.config.mts" ] && mv "$f" src/ || true
          done
          [ -f src/index.css ] || printf '%s\n' '@tailwind base;' '@tailwind components;' '@tailwind utilities;' > src/index.css
          if [ ! -f src/main.tsx ] && [ -f src/App.tsx ]; then
            printf '%s\n' "import React from 'react';" "import ReactDOM from 'react-dom/client';" "import App from './App';" "import './index.css';" "const el = document.getElementById('root');" "if (el) ReactDOM.createRoot(el).render(<React.StrictMode><App /></React.StrictMode>);" > src/main.tsx
          fi
          [ -f tsconfig.node.json ] || printf '%s\n' '{"compilerOptions":{"composite":true,"module":"ESNext","moduleResolution":"Bundler","allowSyntheticDefaultImports":true}}' > tsconfig.node.json
          [ -f index.html ] && sed -i 's|"/src/main\.tsx"|"./src/main.tsx"|g; s|"/src/index\.tsx"|"./src/main.tsx"|g' index.html
          npm run build
      - name: Setup Capacitor and Android
        run: |
          npm install --no-audit --no-fund --legacy-peer-deps @capacitor/core @capacitor/cli @capacitor/android
          npx cap init "Manarat Al-Jouab" "com.manarat.aljouab" --web-dir=dist || true
          npx cap add android || true
          npx cap sync android
      - name: Build Debug APK
        working-directory: android
        run: |
          chmod +x gradlew
          ./gradlew assembleDebug
      - name: Upload APK
        uses: actions/upload-artifact@v4
        with:
          name: manarat-jouab-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
