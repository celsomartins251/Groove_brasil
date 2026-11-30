/*
 * Groove Brasil — adaptador FluidSynth / js-synthesizer
 * Requer os artefatos locais descritos em FLUIDSYNTH_INTEGRATION.md.
 * Não utiliza CDN. Sem os arquivos locais, o app mantém o motor Web Audio provisório.
 */
(function (global) {
  'use strict';

  const DEFAULTS = {
    fluidsynth: './vendor/libfluidsynth-2.4.6.js',
    synthesizer: './vendor/js-synthesizer.min.js',
    worklet: './vendor/js-synthesizer.worklet.min.js',
    soundfont: './soundfonts/GeneralUser-GS.sf2'
  };

  const GM_DRUM_NOTE = {
    surdo: 36, surdo2: 35, pand: 54, tamb: 54, agogo: 68, agogoGrave: 67,
    ganza: 70, caixa: 38, clave: 75, tri: 81, kick: 36,
    snare: 38, hat: 42, brush: 70, ride: 51
  };

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = [...document.scripts].find(s => s.src && new URL(s.src).href === new URL(src, location.href).href);
      if (existing?.dataset.loaded === 'true') return resolve();
      if (existing) {
        existing.addEventListener('load', resolve, { once: true });
        existing.addEventListener('error', () => reject(new Error('Falha ao carregar ' + src)), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.onload = () => { script.dataset.loaded = 'true'; resolve(); };
      script.onerror = () => reject(new Error('Arquivo local ausente ou inválido: ' + src));
      document.head.appendChild(script);
    });
  }

  class EBFluidEngine {
    constructor(options = {}) {
      this.paths = { ...DEFAULTS, ...options };
      this.context = null;
      this.synth = null;
      this.node = null;
      this.sequencer = null;
      this.soundfontId = null;
      this.baseTick = 0;
      this.baseAudioTime = 0;
      this.channels = new Map();
      this.ready = false;
    }

    async load(context, destination, soundfontData = null) {
      if (this.ready) return this;
      this.context = context;
      if (!context.audioWorklet) throw new Error('AudioWorklet não disponível neste navegador.');

      await loadScript(this.paths.fluidsynth);
      await loadScript(this.paths.synthesizer);
      if (!global.JSSynth) throw new Error('Namespace JSSynth não foi carregado.');
      await global.JSSynth.waitForReady();

      await context.audioWorklet.addModule(this.paths.fluidsynth);
      await context.audioWorklet.addModule(this.paths.worklet);

      this.synth = new global.JSSynth.AudioWorkletNodeSynthesizer();
      this.synth.init(context.sampleRate);
      this.node = this.synth.createAudioNode(context);
      this.node.connect(destination);

      if (!soundfontData) {
        const response = await fetch(this.paths.soundfont, { cache: 'no-cache' });
        if (!response.ok) throw new Error('SoundFont local não encontrado: ' + this.paths.soundfont);
        soundfontData = await response.arrayBuffer();
      }
      this.soundfontId = await this.synth.loadSFont(soundfontData);
      this.sequencer = await this.synth.createSequencer();
      await this.sequencer.registerSynthesizer(this.synth);
      this.sequencer.setTimeScale(1000);
      this.ready = true;
      return this;
    }

    async replaceSoundFont(soundfontData, tracks = []) {
      if (!this.ready) throw new Error('O motor FluidSynth ainda não foi inicializado.');
      this.stop();
      const previousId = this.soundfontId;
      const nextId = await this.synth.loadSFont(soundfontData);
      this.soundfontId = nextId;
      if (tracks.length) this.configureTracks(tracks);
      if (Number.isInteger(previousId) && previousId !== nextId) {
        await this.synth.unloadSFontAsync(previousId);
      }
      return nextId;
    }

    configureTracks(tracks) {
      if (!this.ready) return;
      this.stop();
      const midiTracks = tracks.filter(track => !track.sampleKey);
      if (midiTracks.length > 16) throw new Error('O FluidSynth permite no máximo 16 canais MIDI simultâneos nesta configuração.');
      this.channels.clear();
      midiTracks.forEach((track, index) => {
        const channel = index;
        track.fluidChannel = channel;
        this.channels.set(track.id, channel);
        this.synth.midiSetChannelType(channel, true);
        // Banco 128 = banco de percussão GM; programa 0 = kit padrão.
        this.synth.midiProgramSelect(channel, this.soundfontId, 128, 0);
      });
      midiTracks.forEach(track => this.setTrack(track, tracks));
    }

    setTrack(track, tracks) {
      if (!this.ready || track.sampleKey || !Number.isInteger(track.fluidChannel)) return;
      const hasSolo = tracks.some(item => item.solo);
      const audible = !track.mute && (!hasSolo || track.solo);
      const volume = audible ? Math.round(Math.max(0, Math.min(1, track.volume)) * 127) : 0;
      const pan = Math.round((Math.max(-1, Math.min(1, track.pan)) + 1) * 63.5);
      this.synth.midiControl(track.fluidChannel, 7, volume);
      this.synth.midiControl(track.fluidChannel, 10, pan);
    }

    begin(audioTime) {
      if (!this.ready) return Promise.reject(new Error('FluidSynth ainda não foi inicializado.'));
      this.baseAudioTime = audioTime;
      return this.sequencer.getTick().then(tick => { this.baseTick = tick; });
    }

    schedule(track, audioTime, accent) {
      if (!this.ready || !this.sequencer || !Number.isInteger(track.fluidChannel)) return;
      const note = Number.isInteger(track.midiNote) ? track.midiNote : (GM_DRUM_NOTE[track.type] ?? 70);
      const velocity = accent ? 118 : 88;
      const tick = Math.max(this.baseTick, Math.round(this.baseTick + (audioTime - this.baseAudioTime) * 1000));
      this.sequencer.sendEventAt({
        type: 'note', channel: track.fluidChannel, key: note,
        vel: velocity, duration: 95
      }, tick, true);
    }

    stop() {
      if (!this.ready) return;
      this.sequencer.removeAllEvents();
      for (const channel of this.channels.values()) this.synth.midiAllSoundsOff(channel);
    }

    close() {
      try { this.stop(); } catch (_) {}
      try { this.node?.disconnect(); } catch (_) {}
      try { this.sequencer?.close(); } catch (_) {}
      try { this.synth?.close(); } catch (_) {}
      this.ready = false;
      this.synth = this.node = this.sequencer = null;
      this.channels.clear();
    }
  }

  global.EBFluidEngine = EBFluidEngine;
})(window);
