
(() => {
  'use strict';

  class PaviEngineAudio {
    constructor(externalContext=null, externalOutput=null) {
      this.ctx = externalContext;
      this.externalOutput = externalOutput;
      this.built = false;
      this.master = null;
      this.engineBus = null;
      this.exhaustFilter = null;
      this.intakeFilter = null;
      this.turboFilter = null;
      this.osc = [];
      this.gains = {};
      this.noiseSource = null;
      this.enabled = false;
      this.volume = 0.55;
      this.profile = null;
      this.lastThrottle = 0;
      this.lastBoost = -0.4;
      this.lastGear = 0;
      this.lastEngineOn = false;
      this.lastPop = 0;
    }

    async enable(profile) {
      if (!this.built) this._build();
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      this.enabled = true;
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
      this.setProfile(profile);
    }

    disable() {
      this.enabled = false;
      if (!this.ctx || !this.built || !this.master) return;
      this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }

    setVolume(value) {
      this.volume = Math.max(0, Math.min(1, Number(value)));
      if (this.ctx && this.enabled && this.built && this.master) {
        this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.06);
      }
    }

    setProfile(profile) {
      this.profile = profile;
      if (!this.ctx || !profile || !this.built || !this.master) return;
      const s = profile.sound || {};
      this.gains.exhaust.gain.setTargetAtTime(s.exhaust ?? .7, this.ctx.currentTime, .12);
      this.gains.intake.gain.setTargetAtTime(s.intake ?? .4, this.ctx.currentTime, .12);
      this.gains.mechanical.gain.setTargetAtTime(s.mechanical ?? .2, this.ctx.currentTime, .12);
      this.gains.turbo.gain.setTargetAtTime(0, this.ctx.currentTime, .08);
      this.exhaustFilter.frequency.setTargetAtTime(s.kind?.includes('diesel') ? 650 : 1100, this.ctx.currentTime, .1);
      this.intakeFilter.frequency.setTargetAtTime(s.kind?.includes('diesel') ? 850 : 1800, this.ctx.currentTime, .1);
    }

    _build() {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!this.ctx) this.ctx = new AudioContext({latencyHint:'interactive'});
      const now = this.ctx.currentTime;

      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.built = true;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -22;
      compressor.knee.value = 18;
      compressor.ratio.value = 5;
      compressor.attack.value = .004;
      compressor.release.value = .11;

      this.engineBus = this.ctx.createGain();
      this.engineBus.gain.value = .72;

      this.exhaustFilter = this.ctx.createBiquadFilter();
      this.exhaustFilter.type = 'lowpass';
      this.exhaustFilter.frequency.value = 1200;
      this.exhaustFilter.Q.value = 1.2;

      this.intakeFilter = this.ctx.createBiquadFilter();
      this.intakeFilter.type = 'bandpass';
      this.intakeFilter.frequency.value = 1800;
      this.intakeFilter.Q.value = .75;

      this.turboFilter = this.ctx.createBiquadFilter();
      this.turboFilter.type = 'bandpass';
      this.turboFilter.frequency.value = 4500;
      this.turboFilter.Q.value = 7;

      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this._distortionCurve(95);
      shaper.oversample = '2x';

      this.gains.exhaust = this.ctx.createGain();
      this.gains.intake = this.ctx.createGain();
      this.gains.mechanical = this.ctx.createGain();
      this.gains.turbo = this.ctx.createGain();
      this.gains.exhaust.gain.value = .7;
      this.gains.intake.gain.value = .4;
      this.gains.mechanical.gain.value = .2;
      this.gains.turbo.gain.value = 0;

      const types = ['sawtooth','square','triangle','sine'];
      const harmonic = [1, .5, 2, 3];
      for (let i=0;i<4;i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = types[i];
        osc.frequency.value = 30*harmonic[i];
        gain.gain.value = [0.20,0.10,0.08,0.04][i];
        osc.connect(gain);
        if (i<2) gain.connect(this.exhaustFilter);
        else gain.connect(this.intakeFilter);
        osc.start(now);
        this.osc.push({osc,gain,harmonic:harmonic[i]});
      }

      this.exhaustFilter.connect(shaper);
      shaper.connect(this.gains.exhaust);
      this.intakeFilter.connect(this.gains.intake);

      const mechanicalOsc = this.ctx.createOscillator();
      mechanicalOsc.type = 'square';
      mechanicalOsc.frequency.value = 120;
      const mechanicalGain = this.ctx.createGain();
      mechanicalGain.gain.value = .05;
      mechanicalOsc.connect(mechanicalGain).connect(this.gains.mechanical);
      mechanicalOsc.start(now);
      this.mechanicalOsc = mechanicalOsc;
      this.mechanicalOscGain = mechanicalGain;

      const turboOsc = this.ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.value = 2800;
      turboOsc.connect(this.turboFilter).connect(this.gains.turbo);
      turboOsc.start(now);
      this.turboOsc = turboOsc;

      const noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate*2, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*(.65+Math.random()*.35);
      this.noiseSource = this.ctx.createBufferSource();
      this.noiseSource.buffer = noiseBuffer;
      this.noiseSource.loop = true;
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type='bandpass';noiseFilter.frequency.value=1300;noiseFilter.Q.value=.5;
      const noiseGain = this.ctx.createGain();noiseGain.gain.value=.018;
      this.noiseSource.connect(noiseFilter).connect(noiseGain).connect(this.gains.intake);
      this.noiseSource.start(now);
      this.noiseGain = noiseGain;

      Object.values(this.gains).forEach(g=>g.connect(this.engineBus));
      this.engineBus.connect(compressor).connect(this.master);
      this.master.connect(this.externalOutput || this.ctx.destination);
    }

    _distortionCurve(amount) {
      const n = 44100, curve = new Float32Array(n);
      const k = amount;
      for(let i=0;i<n;i++){
        const x=i*2/n-1;
        curve[i]=(3+k)*x*20*Math.PI/180/(Math.PI+k*Math.abs(x));
      }
      return curve;
    }

    update(state, profile) {
      if (!this.ctx || !this.enabled || !profile) return;
      if (!this.profile || this.profile.id !== profile.id) this.setProfile(profile);
      const now=this.ctx.currentTime;
      const sound=profile.sound||{};
      const engineOn=!!state.engineOn;
      const rpm=Math.max(0,Number(state.rpm)||0);
      const throttle=Math.max(0,Math.min(100,Number(state.throttle ?? state.tps)||0));
      const boost=Math.max(-.5,Number(state.boost)||0);
      const firingHz=Math.max(5, rpm/60*profile.cylinders/2)*(sound.pitch||1);
      const active=engineOn ? 1 : (state.starter ? .48 : 0);
      const load=.22+throttle/100*.78;
      const rough=(sound.roughness||.15);

      this.engineBus.gain.setTargetAtTime(active*(.30+.70*load),now,.035);
      this.osc.forEach((o,i)=>{
        o.osc.frequency.setTargetAtTime(firingHz*o.harmonic*(1+(i===1?rough*.018:0)),now,.025);
        const base=[.22,.10,.08,.035][i];
        o.gain.gain.setTargetAtTime(base*(.52+load*.75)*(1+rough*(i===1?1.1:.25)),now,.03);
      });
      this.mechanicalOsc.frequency.setTargetAtTime(Math.max(45,firingHz*2.02),now,.04);
      this.mechanicalOscGain.gain.setTargetAtTime(active*(sound.mechanical||.2)*(.03+rpm/profile.redlineRpm*.07),now,.04);
      this.exhaustFilter.frequency.setTargetAtTime((sound.kind?.includes('diesel')?520:850)+rpm*.18+throttle*7,now,.04);
      this.intakeFilter.frequency.setTargetAtTime(800+rpm*.35+throttle*12,now,.04);
      this.noiseGain.gain.setTargetAtTime(active*(.008+throttle/100*.032),now,.04);

      const turboAmount=Math.max(0,boost)/(profile.maxBoostBar||1);
      this.turboOsc.frequency.setTargetAtTime(2400+rpm*.55+turboAmount*5200,now,.035);
      this.gains.turbo.gain.setTargetAtTime(active*(sound.turbo||0)*turboAmount*.16,now,.04);

      if (engineOn && this.lastEngineOn && this.lastThrottle-throttle>40 && this.lastBoost>.18) {
        this._bov(Math.min(1,this.lastBoost/(profile.maxBoostBar||1)));
      }
      if (state.gear !== this.lastGear && engineOn) this._gearShift(throttle/100);
      if (engineOn && throttle<4 && rpm>2800 && performance.now()-this.lastPop>380 && Math.random()<.055) {
        this._pop(.18+rpm/profile.redlineRpm*.25);
        this.lastPop=performance.now();
      }
      if (state.starter && !this.lastEngineOn) this._starterPulse();

      this.lastThrottle=throttle;
      this.lastBoost=boost;
      this.lastGear=state.gear;
      this.lastEngineOn=engineOn;
    }

    _transientNoise(duration, gainValue, startFreq, endFreq) {
      const now=this.ctx.currentTime;
      const buffer=this.ctx.createBuffer(1,Math.max(1,Math.floor(this.ctx.sampleRate*duration)),this.ctx.sampleRate);
      const d=buffer.getChannelData(0);
      for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);
      const src=this.ctx.createBufferSource();src.buffer=buffer;
      const filter=this.ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.setValueAtTime(startFreq,now);filter.frequency.exponentialRampToValueAtTime(Math.max(80,endFreq),now+duration);
      const gain=this.ctx.createGain();gain.gain.setValueAtTime(gainValue,now);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
      src.connect(filter).connect(gain).connect(this.master);src.start(now);src.stop(now+duration+.02);
    }

    _gearShift(load) {
      if (!this.enabled) return;
      this._transientNoise(.11,.12+.12*load,820,180);
      const now=this.ctx.currentTime;
      const o=this.ctx.createOscillator(),g=this.ctx.createGain();
      o.type='triangle';o.frequency.setValueAtTime(120,now);o.frequency.exponentialRampToValueAtTime(55,now+.08);
      g.gain.setValueAtTime(.08+.08*load,now);g.gain.exponentialRampToValueAtTime(.0001,now+.10);
      o.connect(g).connect(this.master);o.start(now);o.stop(now+.11);
    }

    _bov(intensity) {
      this._transientNoise(.32,.08+.18*intensity,5200,650);
    }

    _pop(intensity) {
      const now=this.ctx.currentTime;
      const o=this.ctx.createOscillator(),g=this.ctx.createGain();
      o.type='square';o.frequency.setValueAtTime(90+Math.random()*70,now);
      g.gain.setValueAtTime(intensity,now);g.gain.exponentialRampToValueAtTime(.0001,now+.075);
      o.connect(g).connect(this.master);o.start(now);o.stop(now+.08);
      this._transientNoise(.065,intensity*.7,1800,180);
    }

    _starterPulse() {
      if (!this.enabled || !this.ctx) return;
      const now=this.ctx.currentTime;
      const o=this.ctx.createOscillator(),g=this.ctx.createGain();
      o.type='sawtooth';o.frequency.value=42;
      g.gain.setValueAtTime(.07,now);g.gain.exponentialRampToValueAtTime(.0001,now+.10);
      o.connect(g).connect(this.master);o.start(now);o.stop(now+.11);
    }
  }

  window.PaviEngineAudio = PaviEngineAudio;
})();
