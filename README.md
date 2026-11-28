# eBatuque — base funcional e preparação FluidSynth

Aplicativo independente para estudo e criação de ritmos brasileiros. Este pacote não altera Groove Lab nem Groove Studio.

## Recursos presentes
- Biblioteca inicial com samba, baião, bossa nova, maracatu, ijexá, frevo, xote, pagode romântico, piseiro, forró, arrocha e vaneira.
- Editor de passos com silêncio, toque normal e acento.
- BPM de 40 a 240, compassos, contagem inicial e metrônomo.
- Mixer por pista com volume, pan, mute e solo.
- Pistas personalizadas, grooves salvos e playlist local.
- Gravação da base e, quando permitido, microfone.
- Importação MIDI básica para conversão de eventos em pistas editáveis.
- Adaptador `fluid-engine.js` preparado para FluidSynth/WebAssembly, AudioWorklet e sequenciador MIDI com agendamento por timestamp.
- Manifesto e service worker básicos para PWA.

## Estado real do motor de áudio
O aplicativo ainda inicia com o motor provisório Web Audio porque os binários de FluidSynth/js-synthesizer e o SoundFont SF2 não estão incluídos neste pacote. Quando os arquivos locais descritos em `FLUIDSYNTH_INTEGRATION.md` forem adicionados ao repositório, o app tentará carregar o FluidSynth; se não conseguir, continuará no motor provisório. Portanto, não considere o motor SF2 ativado ou testado ainda.

## Próxima integração necessária
Consulte `FLUIDSYNTH_INTEGRATION.md`. A arquitetura selecionada usa `js-synthesizer` com FluidSynth em WebAssembly. O sequenciador interno foi escolhido para agendar notas com precisão temporal, evitando disparar `midiNoteOn` antecipadamente pelo agendador da interface.

SoundFont candidato: GeneralUser GS 2.0.3, com licença própria que permite integração em software com atribuição e licença anexada. A licença do autor observa incerteza sobre a procedência de alguns samples; essa ressalva está documentada para avaliação antes da distribuição comercial.

## Testes executados nesta entrega
- Sintaxe JavaScript do `index.html`: aprovada.
- Sintaxe JavaScript do `fluid-engine.js`: aprovada.
- Estrutura JSON do manifesto: será validada no pacote.
- Não foi possível testar o áudio FluidSynth, pois os binários e o SF2 ainda não estão presentes.
- Não foi executado teste físico no Android nem validação real de microfone/PWA neste turno.

## Publicação
Publique o conteúdo desta pasta em `ebatuque/` no repositório GitHub Pages. Para testar PWA e microfone, abra pelo endereço HTTPS do GitHub Pages, não pelo visualizador de arquivos local.
