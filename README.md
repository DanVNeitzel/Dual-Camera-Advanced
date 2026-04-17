# Dual Camera Advanced

Aplicativo web React para capturar **foto e vídeo simultâneos** das câmeras traseira e frontal do celular em um único arquivo combinado.

---

## Sumário

- [Dual Camera Advanced](#dual-camera-advanced)
  - [Sumário](#sumário)
  - [Visão Geral](#visão-geral)
  - [Demo \& Acesso](#demo--acesso)
  - [Funcionalidades](#funcionalidades)
  - [Requisitos](#requisitos)
  - [Instalação e Execução](#instalação-e-execução)
  - [Estrutura do Projeto](#estrutura-do-projeto)
  - [Arquitetura Técnica](#arquitetura-técnica)
    - [`useDeviceList`](#usedevicelist)
    - [`useCameraStream`](#usecamerastream)
    - [`CameraView`](#cameraview)
    - [`QualityPicker`](#qualitypicker)
    - [`PhotoGallery`](#photogallery)
    - [`qualityPresets`](#qualitypresets)
    - [App (`DualCameraApp`)](#app-dualcameraapp)
  - [Presets de Qualidade](#presets-de-qualidade)
  - [Modos de Câmera](#modos-de-câmera)
  - [Fluxo de Captura](#fluxo-de-captura)
    - [Foto](#foto)
    - [Vídeo](#vídeo)
  - [Compatibilidade](#compatibilidade)
  - [Limitações Conhecidas](#limitações-conhecidas)
  - [Telas](#telas)

---

## Visão Geral

O **Dual Camera Advanced** resolve o problema de abrir duas câmeras simultaneamente no browser mobile sem conflito de hardware. Em vez de depender apenas de `facingMode`, o app:

1. Solicita permissão e enumera os dispositivos reais via `enumerateDevices()`
2. Identifica a câmera traseira e frontal pelo rótulo do hardware (`deviceId` real)
3. Inicia as câmeras em sequência (traseira primeiro → frontal depois) para evitar conflito
4. Combina os dois vídeos num canvas offscreen e grava/exporta como **arquivo único**

---

## Demo & Acesso

```bash
# Desenvolvimento local
npm run dev
# Acesse: http://localhost:5173

# Acesso de celular na mesma rede (HTTPS necessário para câmera)
npm run dev -- --host
# Acesse: https://<seu-ip-local>:5173
# (aceite o aviso de certificado autoassinado)
```

> **Importante:** o acesso à câmera exige HTTPS (ou `localhost`). Em produção, use Vercel, Netlify ou qualquer host com SSL.

---

## Telas

### 01 — Dual Camera · Layout Vertical

<img src="screens/01.jpg" width="320" alt="Dual Camera layout vertical" />

Tela principal com as **duas câmeras ativas simultaneamente** em split vertical. A câmera traseira ocupa a metade superior e a frontal a inferior. Cada câmera exibe seu rótulo no canto superior esquerdo e um ponto verde indicando stream ativo.

**Elementos visíveis:**
- **Header:** título DUAL CAMERA, botão de alternar layout (⊟) e botão de galeria (🖼)
- Split screen vertical com bordas arredondadas por câmera
- **Barra de controle inferior:** seletor de câmera (**Dual** ativo), botão ⚙ de configurações
- **Linha de ação:** toggle 📷 Foto / 🎥 Vídeo e botão central de captura (círculo branco = modo foto)

---

### 02 — Dual Camera · Layout Horizontal

<img src="screens/02.jpg" width="320" alt="Dual Camera layout horizontal" />

Mesma tela do modo Dual com o layout alternado para **split horizontal**: câmera traseira à esquerda e frontal à direita, lado a lado. Útil quando o celular está em paisagem ou para comparar as câmeras em colunas.

**Diferenças em relação ao layout vertical:**
- Botão de layout exibe ⊞ (indica que horizontal está ativo)
- Divisor vertical entre as duas câmeras
- Cada câmera ocupa metade da largura da tela

---

### 03 — Modal de Configurações

<img src="screens/03.jpg" width="320" alt="Modal de configurações de qualidade" />

**Bottom sheet modal** aberta ao tocar no botão ⚙ da barra de controle. O fundo da tela fica desfocado (backdrop blur). A modal desliza de baixo para cima com animação suave e fecha ao tocar fora ou pressionar ✕.

**Seção — Qualidade de Foto e Vídeo:**
| Card | Resolução | FPS | Bitrate | Status |
|------|-----------|-----|---------|--------|
| Baixa | 480p 4:3 | 24 fps | 0.8 Mbps | disponível |
| **Média** | **720p 4:3** | **30 fps** | **2.0 Mbps** | ✓ **selecionada** |
| Alta | 1080p 4:3 | 30 fps | 4.0 Mbps | 🔒 somente single |

> No modo Dual, a qualidade Alta fica bloqueada para evitar travamentos (canvas de dois streams simultâneos).

**Seção — Preset Ativo:** exibe os valores reais do preset selecionado em 4 cards:
- Resolução: **960×720** · Taxa de quadros: **30 fps**
- Bitrate vídeo: **2.0 Mbps** · Qualidade foto: **88%**

---

### 04 — Modo Frontal com Galeria

<img src="screens/04.jpg" width="320" alt="Câmera frontal com galeria aberta" />

Tela com o modo **Câmera Frontal** ativo (ocupando a tela inteira) e a **Galeria** aberta sobreposta na parte inferior como bottom sheet. O badge vermelho **1** no ícone de galeria indica o total de itens capturados.

**Galeria:**
- Cabeçalho: *"Galeria · 1 foto · 0 vídeos"* com botão ✕ para fechar
- Miniatura da foto capturada, com legenda identificando a câmera de origem (**Câmera Frontal**)
- Botão 🗑 para excluir o item individualmente
- Botão ℹ para visualizar em tela cheia / fazer download

---

---

## Funcionalidades

| Funcionalidade | Descrição |
|---|---|
| **Dual Camera** | Traseira + frontal simultaneamente em split-screen |
| **Modo single** | Apenas câmera traseira ou apenas frontal (tela cheia) |
| **Foto combinada** | Captura as duas câmeras em uma única imagem JPEG |
| **Vídeo combinado** | Grava as duas câmeras em um único arquivo WebM/MP4 via canvas stream |
| **Áudio** | Microfone incluído na gravação automaticamente |
| **Qualidade** | Três presets (Baixa 480p / Média 720p / Alta 1080p) com fps e bitrate configuráveis |
| **Modal de configuração** | Bottom sheet com cards de qualidade e painel de informações do preset ativo |
| **Galeria** | Visualização, download e exclusão de fotos e vídeos capturados |
| **Layout** | Alterna entre split vertical e horizontal |
| **Responsivo** | Interface otimizada para mobile (100dvh, safe-area, viewport-fit=cover) |

---

## Requisitos

- **Node.js** 18+
- **Navegador:** Android Chrome 90+ (recomendado), Firefox Android
- **Dispositivo:** celular com câmera traseira e frontal
- **Protocolo:** HTTPS (obrigatório para `getUserMedia` em dispositivos reais)

---

## Instalação e Execução

```bash
# 1. Clone ou acesse o diretório
cd dualcameraAdvanced

# 2. Instale as dependências
npm install

# 3. Inicie o servidor de desenvolvimento
npm run dev

# 4. Build de produção
npm run build

# 5. Pré-visualização do build
npm run preview
```

---

## Estrutura do Projeto

```
dualcameraAdvanced/
├── index.html                      # Template HTML com meta tags mobile
├── vite.config.js                  # Configuração do Vite
├── public/
└── src/
    ├── main.jsx                    # Ponto de entrada React
    ├── App.jsx                     # Componente raiz (DualCameraApp)
    ├── App.css                     # Estilos globais da aplicação
    ├── index.css                   # Reset global (html/body 100dvh)
    ├── config/
    │   └── qualityPresets.js       # Definição dos presets de qualidade
    ├── hooks/
    │   ├── useCameraStream.js      # Hook: gerencia stream de uma câmera
    │   └── useDeviceList.js        # Hook: enumera dispositivos de vídeo
    └── components/
        ├── CameraView.jsx          # Visualização de uma câmera (forwardRef)
        ├── CameraView.module.css
        ├── PhotoGallery.jsx        # Galeria de fotos e vídeos
        ├── PhotoGallery.module.css
        ├── QualityPicker.jsx       # Modal de configuração de qualidade
        └── QualityPicker.module.css
```

---

## Arquitetura Técnica

### `useDeviceList`

**Arquivo:** `src/hooks/useDeviceList.js`

Responsável por obter permissão de câmera e mapear os `deviceId` reais de cada câmera física.

**Fluxo:**
1. Verifica suporte a `navigator.mediaDevices.getUserMedia`
2. Abre um stream temporário só para obter permissão (sem permissão, `enumerateDevices` retorna labels vazios)
3. Para o stream imediatamente e chama `enumerateDevices()`
4. Filtra dispositivos do tipo `videoinput` e identifica traseira/frontal por regex no label:
   - Traseira: `/back|rear|environment|traseira|camera2 \d, facing back/i`
   - Frontal: `/front|user|selfie|frontal|camera2 \d, facing front/i`
5. Fallback: se não encontrar por label, usa posição na lista (índice 0 = traseira, 1 = frontal)

**Retorno:**
```js
{
  backId: string | null,    // deviceId da câmera traseira
  frontId: string | null,   // deviceId da câmera frontal
  allDevices: MediaDeviceInfo[],
  loading: boolean,
  error: string | null,
}
```

---

### `useCameraStream`

**Arquivo:** `src/hooks/useCameraStream.js`

**Assinatura:**
```js
useCameraStream(facingMode, canStart, onActive, deviceId, quality)
```

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `facingMode` | `'user' \| 'environment'` | Fallback se `deviceId` não estiver disponível |
| `canStart` | `boolean` | Controla início sequencial (back primeiro, front depois) |
| `onActive` | `function` | Callback disparado quando o stream fica ativo |
| `deviceId` | `string \| null` | ID real do dispositivo (preferido sobre facingMode) |
| `quality` | `{ camW, camH } \| null` | Preset de resolução |

**Estratégia de constraints em 3 níveis:**
```
1. { deviceId: { exact }, width: ideal, height: ideal, aspectRatio: 4/3 }
2. { deviceId }  (sem restrição de resolução)
3. { video: true }  (qualquer câmera disponível)
```

**Expõe:**
```js
{
  videoRef,        // ref do elemento <video>
  error,           // string de erro ou null
  isLoading,       // boolean
  isActive,        // boolean — stream ativo
  isRecording,     // boolean
  capturePhoto,    // () => dataUrl | null
  startRecording,  // (onComplete) => void
  stopRecording,   // () => void
  restart,         // () => Promise<void>
}
```

**Gravação de vídeo:**  
Ao iniciar, tenta obter áudio via `getUserMedia({ audio: true })`. Se falhar, grava apenas o vídeo. Suporta mimeType via detecção automática: `vp9/opus → vp8/opus → webm → mp4`.

---

### `CameraView`

**Arquivo:** `src/components/CameraView.jsx`

Componente `forwardRef` que renderiza um stream de câmera com estados visuais.

**Props:**
| Prop | Tipo | Descrição |
|---|---|---|
| `facingMode` | `string` | `'user'` ou `'environment'` |
| `label` | `string` | Rótulo exibido sobre o vídeo |
| `isRecordingActive` | `boolean` | Exibe borda vermelha e indicador REC |
| `canStart` | `boolean` | Passa para o hook (controle sequencial) |
| `onActive` | `function` | Callback quando o stream ativa |
| `deviceId` | `string \| null` | ID do dispositivo físico |
| `quality` | `object \| null` | Preset de qualidade |

**Métodos expostos via `useImperativeHandle`:**
```js
ref.current.capturePhoto()    // => string (dataUrl JPEG) | null
ref.current.startRecording(onComplete)  // inicia gravação
ref.current.stopRecording()   // para gravação
ref.current.getVideo()        // => HTMLVideoElement | null
```

---

### `QualityPicker`

**Arquivo:** `src/components/QualityPicker.jsx`

Botão ⚙ que abre um **bottom sheet modal** (via `createPortal`) com seleção de qualidade.

**Props:**
| Prop | Tipo | Descrição |
|---|---|---|
| `quality` | `string` | Preset ativo: `'low' \| 'medium' \| 'high'` |
| `cameraMode` | `string` | Modo atual (filtra opções disponíveis) |
| `onChange` | `function` | `(newQuality: string) => void` |
| `disabled` | `boolean` | Desabilita durante gravação |

**Comportamento:**
- Cards de qualidade com resolução, fps e bitrate
- Presets indisponíveis no modo atual aparecem bloqueados (🔒)
- Painel "Preset Ativo" com detalhes do preset selecionado
- Fecha ao clicar no backdrop ou pressionar `Escape`

---

### `PhotoGallery`

**Arquivo:** `src/components/PhotoGallery.jsx`

Galeria de mídia capturada suportando fotos e vídeos.

**Props:**
| Prop | Tipo | Descrição |
|---|---|---|
| `items` | `array` | Lista de itens `{ type, label, dataUrl\|url, mimeType, timestamp }` |
| `onClose` | `function` | Fecha a galeria |
| `onDelete` | `function` | `(timestamp) => void` remove um item |

**Funcionalidades:**
- Visualização de fotos (`<img>`) e vídeos (`<video controls>`)
- Botão de download para cada item
- Exclui individualmente por timestamp

---

### `qualityPresets`

**Arquivo:** `src/config/qualityPresets.js`

Define os presets disponíveis e quais são permitidos por modo de câmera.

```js
QUALITY_PRESETS = {
  low:    { camW: 640,  camH: 480,  fps: 24, videoBitrate: 800_000,   photoQuality: 0.75 },
  medium: { camW: 960,  camH: 720,  fps: 30, videoBitrate: 2_000_000, photoQuality: 0.88 },
  high:   { camW: 1440, camH: 1080, fps: 30, videoBitrate: 4_000_000, photoQuality: 0.95 },
}

PRESETS_BY_MODE = {
  dual:  ['low', 'medium'],    // Alta bloqueada no dual (CPU/memória)
  back:  ['low', 'medium', 'high'],
  front: ['low', 'medium', 'high'],
}
```

---

### App (`DualCameraApp`)

**Arquivo:** `src/App.jsx`

Componente raiz. Gerencia todos os estados e a lógica de captura combinada.

**Estados:**
| Estado | Tipo | Descrição |
|---|---|---|
| `cameraMode` | `'dual'\|'back'\|'front'` | Câmeras ativas |
| `mode` | `'photo'\|'video'` | Modo de captura |
| `quality` | `string` | Preset ativo |
| `isRecording` | `boolean` | Gravação em andamento |
| `backReady` | `boolean` | Flag de init sequencial |
| `layout` | `'vertical'\|'horizontal'` | Split screen |
| `mediaItems` | `array` | Itens capturados |

---

## Presets de Qualidade

| Preset | Resolução/câmera | Aspect | FPS | Bitrate vídeo | JPEG |
|--------|-----------------|--------|-----|---------------|------|
| **Baixa** | 640 × 480 | 4:3 | 24 | 800 kbps | 75% |
| **Média** | 960 × 720 | 4:3 | 30 | 2 Mbps | 88% |
| **Alta** | 1440 × 1080 | 4:3 | 30 | 4 Mbps | 95% |

**Resolução total no modo Dual (vertical):**
- Baixa: 640 × 960
- Média: 960 × 1440
- Alta: 1440 × 2160 *(disponível apenas em single)*

---

## Modos de Câmera

| Modo | Câmeras ativas | Init | Qualidade disponível |
|------|---------------|------|---------------------|
| **Dual** | Traseira + Frontal | Sequencial (back→front) | Baixa, Média |
| **Traseira** | Apenas traseira | Direta | Baixa, Média, Alta |
| **Frontal** | Apenas frontal | Direta | Baixa, Média, Alta |

> Ao mudar de modo, a qualidade é automaticamente ajustada se o preset atual não for compatível.

---

## Fluxo de Captura

### Foto

```
Modo DUAL:
  1. backRef.getVideo() → HTMLVideoElement (960px)
  2. frontRef.getVideo() → HTMLVideoElement (960px)
  3. buildComboCanvas(layout, preset) → canvas (960×1440 ou 1920×720)
  4. ctx.drawImage(backVid) + ctx.drawImage(frontVid)
  5. canvas.toDataURL('image/jpeg', preset.photoQuality)
  → 1 arquivo JPEG

Modo SINGLE:
  1. CameraView.capturePhoto() → canvas.getContext('2d').drawImage(video)
  → 1 arquivo JPEG
```

### Vídeo

```
Modo DUAL:
  1. buildComboCanvas(layout, preset) → canvas offscreen
  2. setInterval(1000/fps) → ctx.drawImage(back) + ctx.drawImage(front)
  3. canvas.captureStream(fps) → MediaStream (somente vídeo)
  4. getUserMedia({ audio: true }) → adiciona faixa de áudio
  5. MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond })
  6. rec.start(100ms chunks) → Blob → URL.createObjectURL
  → 1 arquivo WebM/MP4

Modo SINGLE:
  1. useCameraStream.startRecording()
  2. getUserMedia({ audio: true }) + merge com video tracks
  3. MediaRecorder → Blob
  → 1 arquivo WebM/MP4
```

---

## Compatibilidade

| Navegador | Dual Camera | Gravação | Observação |
|-----------|-------------|----------|------------|
| Android Chrome 90+ | ✅ | ✅ | Recomendado |
| Android Firefox | ✅ | ✅ | Suporte parcial WebM |
| iOS Safari | ❌ | ⚠️ | WebKit bloqueia 2 streams simultâneos; single funciona |
| Desktop Chrome | ✅ | ✅ | Para testes com webcam |
| Desktop Firefox | ✅ | ✅ | |

> No iOS, use o modo **Traseira** ou **Frontal**. O modo Dual exige Camera2 API (Android).

---

## Limitações Conhecidas

- **iOS/Safari:** impossível abrir dois streams `getUserMedia` simultaneamente — limitação do WebKit, não contornável por software
- **Câmeras ultrawide/macro (Android):** alguns dispositivos expõem 3+ câmeras; o `useDeviceList` identifica a principal por label, mas pode selecionar ultrawide em vez da principal
- **HTTPS obrigatório:** `getUserMedia` é bloqueado em HTTP em dispositivos reais (exceto `localhost`)
- **Canvas stream (dual vídeo):** a API `captureStream()` não está disponível em todos os navegadores; verificar `HTMLCanvasElement.captureStream` antes de produção
- **Rotação:** o stream não detecta mudança de orientação automaticamente; recarregar a câmera resolve

