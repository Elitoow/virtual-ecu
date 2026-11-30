
(() => {
  'use strict';

  const profiles = {
    hatch16na: {
      id: 'hatch16na',
      name: 'Hatchback 1.6L 16V NA',
      reference: 'generic naturally aspirated compact profile',
      massKg: 1040,
      cylinders: 4,
      displacementL: 1.6,
      aspiration: 'aspirado',
      drive: 'FWD',
      idleRpm: 850,
      redlineRpm: 6800,
      finalDrive: 4.21,
      gears: [3.73, 2.05, 1.39, 1.03, 0.79],
      tireDiameterM: 0.576,
      dragCd: 0.33,
      frontalAreaM2: 2.02,
      rollingCrr: 0.014,
      drivetrainEfficiency: 0.86,
      baseBoostBar: 0,
      maxBoostBar: 0,
      turboLag: 0,
      torqueCurve: [[800,95],[1500,125],[2500,145],[3500,151],[4500,147],[5500,137],[6500,115]],
      sound: {kind:'na4', exhaust:0.62, intake:0.58, mechanical:0.24, turbo:0, pitch:1.04, roughness:0.12}
    },
    ap18turbo: {
      id: 'ap18turbo',
      name: 'Compact 1.8L Turbo',
      reference: 'generic light turbo profile',
      massKg: 990,
      cylinders: 4,
      displacementL: 1.8,
      aspiration: 'turbo',
      drive: 'FWD',
      idleRpm: 930,
      redlineRpm: 7000,
      finalDrive: 4.11,
      gears: [3.45, 1.94, 1.29, 0.97, 0.80],
      tireDiameterM: 0.577,
      dragCd: 0.36,
      frontalAreaM2: 1.95,
      rollingCrr: 0.015,
      drivetrainEfficiency: 0.84,
      baseBoostBar: 0.55,
      maxBoostBar: 1.50,
      turboLag: 0.72,
      torqueCurve: [[900,112],[1800,155],[2500,205],[3200,245],[4200,252],[5200,235],[6200,205],[6900,175]],
      sound: {kind:'turbo4', exhaust:0.76, intake:0.46, mechanical:0.20, turbo:0.46, pitch:0.96, roughness:0.16}
    },
    saveiro16td: {
      id: 'saveiro16td',
      name: 'Compact Pickup 1.6L Turbo Diesel',
      reference: 'experimental light diesel profile',
      massKg: 1160,
      cylinders: 4,
      displacementL: 1.6,
      aspiration: 'turbo diesel',
      drive: 'FWD',
      idleRpm: 820,
      redlineRpm: 5000,
      finalDrive: 4.24,
      gears: [3.78, 2.12, 1.36, 0.97, 0.76],
      tireDiameterM: 0.614,
      dragCd: 0.39,
      frontalAreaM2: 2.15,
      rollingCrr: 0.017,
      drivetrainEfficiency: 0.82,
      baseBoostBar: 0.75,
      maxBoostBar: 1.60,
      turboLag: 0.92,
      torqueCurve: [[700,105],[1200,175],[1800,245],[2500,265],[3300,242],[4200,190],[4900,145]],
      sound: {kind:'diesel4', exhaust:0.72, intake:0.30, mechanical:0.52, turbo:0.50, pitch:0.78, roughness:0.32}
    },
    lancer20tawd: {
      id: 'lancer20tawd',
      name: 'Sport Sedan 2.0L Turbo AWD',
      reference: 'generic sport all-wheel-drive turbo profile',
      massKg: 1540,
      cylinders: 4,
      displacementL: 2.0,
      aspiration: 'turbo',
      drive: 'AWD',
      idleRpm: 850,
      redlineRpm: 7200,
      finalDrive: 4.06,
      gears: [3.66, 2.37, 1.75, 1.32, 1.00, 0.79],
      tireDiameterM: 0.635,
      dragCd: 0.34,
      frontalAreaM2: 2.18,
      rollingCrr: 0.014,
      drivetrainEfficiency: 0.78,
      baseBoostBar: 0.95,
      maxBoostBar: 1.70,
      turboLag: 0.58,
      torqueCurve: [[900,125],[1800,220],[2600,330],[3500,365],[4500,370],[5600,345],[6600,300],[7100,260]],
      sound: {kind:'turbo4deep', exhaust:0.82, intake:0.42, mechanical:0.18, turbo:0.55, pitch:0.91, roughness:0.14}
    },
    coupe20trwd: {
      id: 'coupe20trwd',
      name: 'Sport Coupe 2.0L Turbo RWD',
      reference: 'generic rear-wheel-drive traction-test profile',
      massKg: 1320,
      cylinders: 4,
      displacementL: 2.0,
      aspiration: 'turbo',
      drive: 'RWD',
      idleRpm: 900,
      redlineRpm: 7500,
      finalDrive: 3.91,
      gears: [3.63, 2.19, 1.54, 1.21, 1.00, 0.83],
      tireDiameterM: 0.647,
      dragCd: 0.31,
      frontalAreaM2: 2.05,
      rollingCrr: 0.014,
      drivetrainEfficiency: 0.84,
      baseBoostBar: 0.85,
      maxBoostBar: 1.80,
      turboLag: 0.66,
      torqueCurve: [[900,125],[1800,185],[2800,285],[3800,330],[4800,335],[5800,315],[6800,280],[7400,245]],
      sound: {kind:'turbo4', exhaust:0.84, intake:0.50, mechanical:0.18, turbo:0.58, pitch:1.00, roughness:0.15}
    },
    track10t: {
      id: 'track10t',
      name: 'Track Prototype 1.0L Turbo',
      reference: 'generic lightweight track profile',
      massKg: 720,
      cylinders: 3,
      displacementL: 1.0,
      aspiration: 'turbo',
      drive: 'RWD',
      idleRpm: 1050,
      redlineRpm: 8200,
      finalDrive: 4.55,
      gears: [3.20, 2.10, 1.55, 1.23, 1.03, 0.87],
      tireDiameterM: 0.590,
      dragCd: 0.42,
      frontalAreaM2: 1.55,
      rollingCrr: 0.013,
      drivetrainEfficiency: 0.86,
      baseBoostBar: 1.05,
      maxBoostBar: 1.80,
      turboLag: 0.48,
      torqueCurve: [[1000,72],[2200,118],[3500,170],[4700,185],[6000,181],[7200,165],[8100,145]],
      sound: {kind:'turbo3', exhaust:0.72, intake:0.58, mechanical:0.20, turbo:0.62, pitch:1.14, roughness:0.22}
    }
  };

  function cloneProfile(id) {
    const profile = profiles[id] || profiles.hatch16na;
    return JSON.parse(JSON.stringify(profile));
  }

  function interpolateCurve(curve, rpm) {
    if (rpm <= curve[0][0]) return curve[0][1];
    for (let i = 1; i < curve.length; i++) {
      if (rpm <= curve[i][0]) {
        const [x0,y0] = curve[i-1];
        const [x1,y1] = curve[i];
        const t = (rpm-x0)/(x1-x0);
        return y0+(y1-y0)*t;
      }
    }
    return curve[curve.length-1][1];
  }

  window.PaviVehicleProfiles = {
    all: profiles,
    clone: cloneProfile,
    torqueAt(profile, rpm) { return interpolateCurve(profile.torqueCurve, rpm); }
  };
})();
