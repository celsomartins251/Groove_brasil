# Groove Brasil — integração do motor FluidSynth

## Estado desta etapa

Os três arquivos de runtime foram adicionados ao repositório em `vendor/` a partir do pacote oficial `js-synthesizer` 1.13.0. O Service Worker foi configurado para pré-carregá-los no cache local. O arquivo SF2 escolhido pelo usuário é salvo no IndexedDB do próprio dispositivo e restaurado automaticamente na próxima abertura; o SoundFont não é enviado ao GitHub. É necessário abrir o app online uma vez, importar o SF2 e aguardar o cache do PWA antes de usar tudo offline.

A integração ainda precisa de teste real de áudio no Chrome Android e validação do modo offline no dispositivo; a presença dos arquivos no repositório, por si só, não comprova a reprodução sonora.

O adaptador `fluid-engine.js` foi criado para usar FluidSynth em WebAssembly com `AudioWorklet` e sequenciador MIDI interno. O aplicativo continua funcionando com o sintetizador Web Audio provisório quando os arquivos de distribuição ainda não estiverem instalados. Portanto, esta entrega prepara a integração, mas **não declara o FluidSynth ativo**.

## Biblioteca técnica selecionada

`js-synthesizer` (projeto jet2jet) usa uma compilação WebAssembly do FluidSynth. A API consultada confirma:

- `AudioWorkletNodeSynthesizer` para saída de áudio em AudioWorklet;
- `createAudioNode()` para conectar o sintetizador ao grafo Web Audio;
- `loadSFont(ArrayBuffer)` para carregar o SF2;
- `createSequencer()` + `registerSynthesizer()` para agendar eventos MIDI com timestamp;
- `sendEventAt()` para agendar notas sem depender de `setTimeout` na interface;
- `midiSetChannelType`, `midiProgramSelect`, `midiControl` e `midiAllSoundsOff` para configurar canais, kit, volume, pan e parada.

O sequenciador é importante: chamar `midiNoteOn()` diretamente no agendador atual acionaria a nota no instante da chamada, não no instante futuro representado por `AudioContext.currentTime`. O adaptador usa eventos com tempo absoluto do sequenciador para preservar a precisão rítmica.

## Arquivos locais necessários

Colocar os arquivos abaixo no repositório, sem CDN:

```text
ebatuque/
  vendor/
    libfluidsynth-2.4.6.js
    js-synthesizer.min.js
    js-synthesizer.worklet.min.js
  soundfonts/
    GeneralUser-GS.sf2
  licenses/
    js-synthesizer-BSD-3-Clause.txt
    FluidSynth-LGPL-2.1.txt
    GeneralUser-GS-License.txt
```

Os dois arquivos `js-synthesizer` devem vir da distribuição npm oficial da mesma versão escolhida. O arquivo `libfluidsynth-2.4.6.js` deve vir da pasta `externals` correspondente. Não misturar versões entre os três arquivos.

## SoundFont candidato

Candidato recomendado para a primeira integração: **GeneralUser GS 2.0.3**, aproximadamente 32 MB, compatível com GM/GS e com 13 kits de percussão. A licença do autor permite inclusão em projetos de software, inclusive comerciais, desde que haja atribuição e a licença acompanhe a distribuição. O próprio autor ressalta que não consegue garantir a origem de todos os samples de terceiros; essa ressalva deve ser considerada antes de uma distribuição comercial ampla.

A licença não autoriza vender o SoundFont isoladamente nem incluí-lo como parte de uma coleção de SoundFonts. O Groove Brasil o utilizaria como banco de som integrado ao aplicativo, com crédito e cópia integral da licença.

## Mapeamento inicial de percussão GM

| Pista do Groove Brasil | Nota GM | Timbre aproximado |
|---|---:|---|
| Surdo | 36 | Bass Drum 1 |
| Surdo grave / zabumba | 35 | Acoustic Bass Drum |
| Pandeiro | 54 | Tambourine |
| Tamborim | 75 | Claves |
| Agogô | 67 | High Agogo |
| Ganzá | 70 | Maracas |
| Caixa | 38 | Acoustic Snare |
| Clave | 75 | Claves |
| Triângulo | 81 | Open Triangle |
| Bumbo | 36 | Bass Drum 1 |
| Chimbal | 42 | Closed Hi-Hat |

São aproximações GM, não gravações autênticas dos instrumentos brasileiros. O mapeamento deverá ser ouvido e ajustado no dispositivo de destino; um banco de percussão dedicado pode ser avaliado posteriormente.

## Canais e mixer

Cada pista recebe um canal MIDI independente (até 16 pistas simultâneas nesta primeira implementação). O canal é configurado como percussão e recebe o kit padrão. O mixer envia CC7 (volume) e CC10 (pan); mute e solo são aplicados recalculando CC7 de todas as pistas. Ao remover ou recriar pistas, os canais são reconfigurados.

## Testes obrigatórios antes de ativar por padrão

1. Verificar inicialização do WebAssembly e do AudioWorklet no Chrome Android.
2. Confirmar que o SF2 carrega sem erro e que o kit padrão é selecionado.
3. Conferir bumbo, caixa, chimbal, tamborim, agogô e triângulo em cada pista.
4. Medir estabilidade de tempo em 40, 100, 180 e 240 BPM.
5. Testar mute, solo, volume, pan e gravação da saída do FluidSynth.
6. Fechar e reabrir o PWA offline; confirmar que JS, WASM e SF2 estão no cache.
7. Verificar consumo de memória no Galaxy Tab e no celular Android.

## Licenças

- `js-synthesizer`: BSD-3-Clause.
- `libfluidsynth` / `fluidsynth-emscripten`: LGPL-2.1; manter avisos, licença e forma de acesso ao código-fonte correspondente conforme os termos da licença.
- `GeneralUser GS`: licença própria do autor, versão 2.0; incluir o texto integral da licença e atribuição.

Não remover os avisos de licença nem tratar o conjunto como um único componente sob uma licença única.
