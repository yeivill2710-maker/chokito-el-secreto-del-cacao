/**
 * ============================================================================
 * CHOKITO: EL SECRETO DEL CACAO
 * Videojuego de plataformas 2D en estilo ilustrado / vectorial dibujado a mano
 * HTML5 Canvas HD (1280x720) + CSS3 + JavaScript + Web Audio API (música pirata)
 * ============================================================================
 */

(() => {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. CONSTANTES DE CONFIGURACIÓN Y FÍSICA
  // --------------------------------------------------------------------------
  const CANVAS_W = 640;         // Coordenadas lógicas de juego (render HD 2x -> 1280x720)
  const CANVAS_H = 360;
  const RENDER_SCALE = 2;

  const GRAVITY = 1280;         // Gravedad (px/s²)
  const MAX_FALL_SPEED = 620;   // Velocidad terminal de caída
  const WALK_SPEED = 152;       // Velocidad base al caminar
  const RUN_SPEED = 222;        // Velocidad al correr (sprint o inercia)
  const JUMP_VELOCITY = -468;   // Impulso vertical de salto (~85px de altura máx.)
  const COYOTE_TIME = 0.11;     // Tiempo de gracia tras dejar un borde
  const JUMP_BUFFER = 0.12;     // Margen de anticipación de salto antes de tocar suelo
  const THROW_COOLDOWN = 0.34;  // Enfriamiento entre bolas de cacao
  const INVULN_TIME = 1.35;     // Invulnerabilidad tras recibir daño

  // Paleta cálida y natural de cacao artesanal
  const PALETTE = {
    ink: '#221007',
    cacaoDeep: '#241108',
    cacaoDark: '#3d1d0d',
    cacaoMid: '#5c2e14',
    cacaoLight: '#844824',
    cacaoSheen: '#b06b40',
    cream: '#f6e7c8',
    beige: '#dcc196',
    beigeDark: '#b39468',
    terracotta: '#c45b3b',
    terracottaDark: '#8a341b',
    olive: '#5e6d3b',
    oliveLight: '#839850',
    oliveDark: '#323c1b',
    gold: '#e8b838',
    goldBright: '#fff1a6',
    goldDark: '#9c6c12',
    eyeWhite: '#fffaf0',
    pupil: '#1a0c05',
    cheek: '#db6c4e'
  };

  // --------------------------------------------------------------------------
  // 2. MOTOR DE ARTE VECTORIAL 2D DIBUJADO A MANO
  // --------------------------------------------------------------------------
  const VectorArt = {
    roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    },

    /**
     * Dibuja a Chokito en estilo 2D ilustrado a mano con curvas suaves,
     * sombreado artesanal, mochila, sombrero de explorador y animaciones.
     */
    drawChokito(ctx, cx, bottomY, opts = {}) {
      const {
        facing = 1,
        state = 'idle',
        animTime = 0,
        scale = 1,
        blink = false,
        squashX = 1,
        squashY = 1
      } = opts;

      ctx.save();
      ctx.translate(cx, bottomY);
      ctx.scale(facing * scale * squashX, scale * squashY);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Parámetros dinámicos de pose según animación
      let bodyTilt = 0;
      let bodyBob = 0;
      let legSwing = 0;
      let armSwing = 0;
      let hatLift = 0;
      let hatTilt = 0;
      let mouthMode = 'smile'; // smile | grin | open | surprised

      if (state === 'idle') {
        bodyBob = Math.sin(animTime * 3.2) * 1.1;
        armSwing = Math.sin(animTime * 3.2) * 0.08;
      } else if (state === 'walk') {
        const cyc = animTime * 9;
        bodyBob = Math.abs(Math.sin(cyc)) * -2;
        bodyTilt = 0.05;
        legSwing = Math.sin(cyc) * 0.55;
        armSwing = -Math.sin(cyc) * 0.45;
      } else if (state === 'run') {
        const cyc = animTime * 15;
        bodyBob = Math.abs(Math.sin(cyc)) * -2.8;
        bodyTilt = 0.14;
        hatTilt = -0.06;
        legSwing = Math.sin(cyc) * 0.85;
        armSwing = -Math.sin(cyc) * 0.78;
        mouthMode = 'grin';
      } else if (state === 'jump') {
        bodyTilt = -0.05;
        hatLift = -1.5;
        hatTilt = -0.08;
        legSwing = 0.35;
        armSwing = -1.25;
        mouthMode = 'grin';
      } else if (state === 'fall') {
        bodyTilt = 0.06;
        hatLift = -3.2;
        hatTilt = -0.14;
        legSwing = -0.35;
        armSwing = -0.95;
        mouthMode = 'open';
      } else if (state === 'throw') {
        bodyTilt = 0.12;
        armSwing = -1.45;
        mouthMode = 'grin';
      } else if (state === 'hurt') {
        bodyTilt = -0.18;
        hatLift = -2.5;
        hatTilt = -0.22;
        armSwing = -0.8;
        mouthMode = 'surprised';
      } else if (state === 'celebrate') {
        bodyBob = -Math.abs(Math.sin(animTime * 8.5)) * 6;
        armSwing = -1.55 + Math.sin(animTime * 16) * 0.2;
        legSwing = Math.sin(animTime * 8.5) * 0.25;
        hatLift = -Math.abs(Math.sin(animTime * 8.5)) * 2;
        mouthMode = 'grin';
      }

      ctx.translate(0, bodyBob);
      ctx.rotate(bodyTilt);

      // 1) Mochila de aventura (detrás de la espalda)
      ctx.save();
      ctx.translate(-11, -21 + Math.abs(bodyBob) * 0.3);
      ctx.rotate(-0.08);
      const packGrad = ctx.createLinearGradient(-6, -8, 6, 10);
      packGrad.addColorStop(0, PALETTE.oliveLight);
      packGrad.addColorStop(1, PALETTE.oliveDark);
      ctx.fillStyle = packGrad;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.8;
      this.roundRect(ctx, -6, -8, 11, 16, 4.5);
      ctx.fill();
      ctx.stroke();
      // Solapa y hebilla dorada de mochila
      ctx.fillStyle = PALETTE.olive;
      this.roundRect(ctx, -6, -8, 11, 7, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(-3, -2, 4, 3);
      ctx.restore();

      // 2) Piernas y botitas traseras y delanteras
      const drawLeg = (hipX, swing, isFront) => {
        ctx.save();
        ctx.translate(hipX, -8);
        ctx.rotate(swing);
        ctx.fillStyle = isFront ? PALETTE.cacaoMid : PALETTE.cacaoDark;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.7;
        this.roundRect(ctx, -3, -1, 6, 6, 2.5);
        ctx.fill();
        ctx.stroke();
        // Botita redondeada de explorador
        ctx.fillStyle = isFront ? PALETTE.cacaoDark : '#2b1307';
        this.roundRect(ctx, -3.5, 3, 8, 5.2, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      drawLeg(-4.5, -legSwing, false);
      drawLeg(4.5, legSwing, true);

      // 3) Brazo trasero
      ctx.save();
      ctx.translate(7, -18);
      ctx.rotate(state === 'jump' || state === 'celebrate' ? armSwing : -armSwing * 0.7);
      ctx.fillStyle = PALETTE.cacaoDark;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.6;
      this.roundRect(ctx, -2.5, 0, 5, 9, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 4) Cuerpo + cabeza integrados de chocolate artesanal (silueta regordeta tipo trufa/gota)
      const bodyGrad = ctx.createRadialGradient(-4, -27, 2, 0, -21, 19);
      bodyGrad.addColorStop(0, PALETTE.cacaoSheen);
      bodyGrad.addColorStop(0.45, PALETTE.cacaoMid);
      bodyGrad.addColorStop(1, PALETTE.cacaoDark);

      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -35);
      ctx.bezierCurveTo(11, -35, 14.5, -26, 13.5, -16);
      ctx.bezierCurveTo(13, -8, 8, -5.5, 0, -5.5);
      ctx.bezierCurveTo(-8, -5.5, -13, -8, -13.5, -16);
      ctx.bezierCurveTo(-14.5, -26, -11, -35, 0, -35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Detalles de textura artesanal de chocolate (brillo satinado + vetas de cacao)
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(-5.5, -27, 3.2, 5.5, 0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(246, 231, 200, 0.22)';
      ctx.fill();

      // Motivo sutil de tableta / espiral en la pancita
      ctx.strokeStyle = 'rgba(34, 16, 7, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(1, -13.5, 4.2, 0.2, Math.PI * 1.45);
      ctx.stroke();
      // Pequeñas motas de cacao tostado
      ctx.fillStyle = 'rgba(34, 16, 7, 0.4)';
      ctx.beginPath();
      ctx.arc(-6, -14, 1.1, 0, Math.PI * 2);
      ctx.arc(6.5, -12, 0.9, 0, Math.PI * 2);
      ctx.arc(-2, -9, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5) Rostro expresivo: ojos grandes, mejillas y sonrisa amigable
      const drawEye = (ex, ey, rx, ry) => {
        if (blink) {
          ctx.strokeStyle = PALETTE.ink;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(ex, ey + 0.5, rx, 0.1, Math.PI - 0.1);
          ctx.stroke();
          return;
        }
        ctx.fillStyle = PALETTE.eyeWhite;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pupila y destello
        ctx.fillStyle = PALETTE.pupil;
        ctx.beginPath();
        ctx.ellipse(ex + 0.8, ey + 0.4, rx * 0.56, ry * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 0.3, ey - 1.1, 1.1, 0, Math.PI * 2);
        ctx.fill();
      };

      drawEye(-1.5, -24.2, 2.9, 3.6);
      drawEye(6.5, -24.2, 2.9, 3.6);

      // Cejas expresivas dibujadas según emoción
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.3;
      if (state === 'run' || state === 'throw') {
        ctx.beginPath();
        ctx.moveTo(-4, -29);
        ctx.lineTo(0.5, -28);
        ctx.moveTo(4.5, -28);
        ctx.lineTo(9, -29);
        ctx.stroke();
      } else if (state === 'hurt' || state === 'fall') {
        ctx.beginPath();
        ctx.moveTo(-4.2, -28);
        ctx.lineTo(0.5, -29.5);
        ctx.moveTo(4.5, -29.5);
        ctx.lineTo(9.2, -28);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(-1.5, -28.2, 2.6, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(6.5, -28.2, 2.6, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }

      // Mejillas cálidas de terracota
      ctx.fillStyle = 'rgba(219, 108, 78, 0.68)';
      ctx.beginPath();
      ctx.ellipse(-4.5, -19.8, 2.5, 1.4, 0, 0, Math.PI * 2);
      ctx.ellipse(8.8, -19.8, 2.5, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Boca expresiva
      ctx.strokeStyle = PALETTE.cream;
      ctx.lineWidth = 1.6;
      if (mouthMode === 'smile') {
        ctx.beginPath();
        ctx.arc(2.5, -19.8, 3.2, 0.2, Math.PI - 0.2);
        ctx.stroke();
      } else if (mouthMode === 'grin') {
        ctx.fillStyle = PALETTE.cream;
        ctx.beginPath();
        ctx.arc(2.5, -19.8, 3.5, 0.05, Math.PI - 0.05);
        ctx.closePath();
        ctx.fill();
      } else if (mouthMode === 'open' || mouthMode === 'surprised') {
        ctx.fillStyle = PALETTE.terracotta;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(2.5, -18.5, 2.1, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 6) Sombrero de explorador beige/marrón con cinta terracota e insignia dorada
      ctx.save();
      ctx.translate(0, -32.5 + hatLift);
      ctx.rotate(hatTilt);

      // Copa del sombrero
      const hatGrad = ctx.createLinearGradient(-9, -12, 9, 0);
      hatGrad.addColorStop(0, PALETTE.cream);
      hatGrad.addColorStop(1, PALETTE.beigeDark);
      ctx.fillStyle = hatGrad;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-9, -1);
      ctx.bezierCurveTo(-8.5, -12, 8.5, -12, 9, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cinta de terracota
      ctx.fillStyle = PALETTE.terracotta;
      this.roundRect(ctx, -9.2, -3.5, 18.4, 3.4, 1.5);
      ctx.fill();
      ctx.stroke();

      // Ala ancha curva del sombrero
      ctx.fillStyle = PALETTE.beige;
      ctx.beginPath();
      ctx.ellipse(0.5, 0, 15.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Luz superior del ala
      ctx.strokeStyle = 'rgba(255, 250, 235, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0.5, 0, 12.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Insignia dorada de hoja de cacao
      ctx.fillStyle = PALETTE.goldBright;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(4.5, -5.5, 2.8, 1.9, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 7) Brazo delantero (lanza bolas de cacao o balancea al caminar)
      ctx.save();
      ctx.translate(-5.5, -17.5);
      ctx.rotate(armSwing);
      ctx.fillStyle = PALETTE.cacaoMid;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.7;
      this.roundRect(ctx, -2.8, -1, 5.6, 10, 2.8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    },

    drawBeetle(ctx, e, time) {
      const cx = e.x + e.w / 2;
      const cy = e.y + e.h;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(e.facing, 1);
      ctx.lineJoin = 'round';

      // Patitas animadas
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        const step = Math.sin(time * 12 + i * 1.8) * 2.5;
        ctx.beginPath();
        ctx.moveTo(i * 6, -4);
        ctx.lineTo(i * 7 + step, 0);
        ctx.stroke();
      }

      // Caparazón acorazado curvado
      const shellGrad = ctx.createRadialGradient(-3, -13, 2, 0, -10, 15);
      shellGrad.addColorStop(0, '#96587e');
      shellGrad.addColorStop(0.55, '#5a324e');
      shellGrad.addColorStop(1, '#2b1424');
      ctx.fillStyle = shellGrad;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-13, -3);
      ctx.bezierCurveTo(-13, -18, 11, -18, 13, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cuerno dorado
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(10, -9);
      ctx.quadraticCurveTo(18, -17, 15, -19);
      ctx.quadraticCurveTo(13, -14, 8, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ojo brillante
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(7, -8.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.terracottaDark;
      ctx.beginPath();
      ctx.arc(7.8, -8.5, 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    },

    drawSlime(ctx, e) {
      const cx = e.x + e.w / 2;
      const bottomY = e.baseY + e.h;
      const lift = e.baseY - e.y;
      const stretchY = 1 + lift * 0.015;
      const stretchX = 1 / Math.sqrt(stretchY);

      ctx.save();
      ctx.translate(cx, e.y + e.h);
      ctx.scale(stretchX, stretchY);
      ctx.lineJoin = 'round';

      // Sombra suave debajo cuando salta
      ctx.fillStyle = 'rgba(20, 8, 3, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, lift, 11, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Base gelatinosa verde oliva
      ctx.fillStyle = PALETTE.oliveLight;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.bezierCurveTo(-14, -12, 14, -12, 12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sombrero de espora terracota con motas crema
      const capGrad = ctx.createLinearGradient(0, -19, 0, -6);
      capGrad.addColorStop(0, '#dc6c49');
      capGrad.addColorStop(1, PALETTE.terracottaDark);
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.bezierCurveTo(-13, -20, 13, -20, 14, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(-5, -13, 2, 0, Math.PI * 2);
      ctx.arc(5, -14, 1.6, 0, Math.PI * 2);
      ctx.arc(0, -10.5, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Ojos traviesos
      const eyeOffset = e.facing * 2;
      ctx.fillStyle = PALETTE.eyeWhite;
      ctx.beginPath();
      ctx.arc(-3.5 + eyeOffset, -4.5, 2.3, 0, Math.PI * 2);
      ctx.arc(3.5 + eyeOffset, -4.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(-3 + eyeOffset, -4.5, 1.1, 0, Math.PI * 2);
      ctx.arc(4 + eyeOffset, -4.5, 1.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    },

    drawBat(ctx, e, time) {
      const cx = e.x + e.w / 2;
      const cy = e.y + e.h / 2;
      const flap = Math.sin(time * 15 + e.animPhase) * 7;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.7;

      // Alas membranosas estilizadas
      const drawWing = (dir) => {
        ctx.fillStyle = '#4e3756';
        ctx.beginPath();
        ctx.moveTo(dir * 4, 0);
        ctx.quadraticCurveTo(dir * 13, -10 + flap, dir * 18, -3 + flap);
        ctx.quadraticCurveTo(dir * 12, 4 + flap * 0.4, dir * 9, 5);
        ctx.quadraticCurveTo(dir * 6, 3, dir * 4, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };
      drawWing(-1);
      drawWing(1);

      // Cuerpo redondo + orejitas
      ctx.fillStyle = '#38253f';
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(-8, -11);
      ctx.lineTo(-2, -7);
      ctx.lineTo(2, -7);
      ctx.lineTo(8, -11);
      ctx.lineTo(6, -4);
      ctx.arc(0, 0, 7.5, -0.35, Math.PI + 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ojos brillantes
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(-2.6, -1, 1.7, 0, Math.PI * 2);
      ctx.arc(2.6, -1, 1.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    },

    drawCollectible(ctx, item, time) {
      const bob = Math.sin(time * 4.2 + item.bobOffset) * 3;
      const cx = item.x + 12;
      const cy = item.y + 12 + bob;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.lineJoin = 'round';

      if (item.type === 'seed') {
        // Halo dorado suave de energía ancestral
        const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 19);
        halo.addColorStop(0, 'rgba(255, 241, 166, 0.65)');
        halo.addColorStop(1, 'rgba(232, 184, 56, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.fill();

        // Mazorca/semilla ancestral dorada esculpida
        const podGrad = ctx.createLinearGradient(-7, -11, 7, 11);
        podGrad.addColorStop(0, PALETTE.goldBright);
        podGrad.addColorStop(0.5, PALETTE.gold);
        podGrad.addColorStop(1, PALETTE.goldDark);
        ctx.fillStyle = podGrad;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.bezierCurveTo(9, -6, 9, 6, 0, 11);
        ctx.bezierCurveTo(-9, 6, -9, -6, 0, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Surco y brillo
        ctx.strokeStyle = 'rgba(156, 108, 18, 0.65)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(0, 8);
        ctx.stroke();

        // Hojita verde en la punta
        ctx.fillStyle = PALETTE.oliveLight;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(3, -11, 4, 2, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (item.type === 'bean') {
        ctx.rotate(-0.25);
        const beanGrad = ctx.createRadialGradient(-2, -3, 1, 0, 0, 10);
        beanGrad.addColorStop(0, PALETTE.cacaoSheen);
        beanGrad.addColorStop(0.65, PALETTE.cacaoMid);
        beanGrad.addColorStop(1, PALETTE.cacaoDark);
        ctx.fillStyle = beanGrad;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 6.2, 8.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.quadraticCurveTo(1.8, 0, -0.5, 6);
        ctx.stroke();
      } else if (item.type === 'coin') {
        const spin = Math.max(0.26, Math.abs(Math.cos(time * 4.5 + item.bobOffset)));
        ctx.scale(spin, 1);
        const coinGrad = ctx.createRadialGradient(-2, -3, 1, 0, 0, 10);
        coinGrad.addColorStop(0, PALETTE.goldBright);
        coinGrad.addColorStop(0.6, PALETTE.gold);
        coinGrad.addColorStop(1, PALETTE.goldDark);
        ctx.fillStyle = coinGrad;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = PALETTE.goldBright;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (item.type === 'heart') {
        const hGrad = ctx.createRadialGradient(-2, -3, 1, 0, 0, 11);
        hGrad.addColorStop(0, '#ff8f75');
        hGrad.addColorStop(0.6, PALETTE.terracotta);
        hGrad.addColorStop(1, PALETTE.terracottaDark);
        ctx.fillStyle = hGrad;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.bezierCurveTo(-11, 1, -11, -8, -4.5, -8);
        ctx.bezierCurveTo(-1.5, -8, 0, -5, 0, -4);
        ctx.bezierCurveTo(0, -5, 1.5, -8, 4.5, -8);
        ctx.bezierCurveTo(11, -8, 11, 1, 0, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.arc(-4.2, -4.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    },

    drawCacaoBall(ctx, b) {
      ctx.save();
      ctx.translate(b.x + 7, b.y + 7);
      // Estela suave de energía de cacao
      ctx.fillStyle = 'rgba(232, 184, 56, 0.25)';
      ctx.beginPath();
      ctx.arc(-Math.sign(b.vx) * 5, 0, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(b.rot);
      const grad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 8);
      grad.addColorStop(0, PALETTE.beige);
      grad.addColorStop(0.45, PALETTE.cacaoLight);
      grad.addColorStop(1, PALETTE.cacaoDeep);
      ctx.fillStyle = grad;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Espiral artesanal
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 1.3);
      ctx.stroke();
      ctx.restore();
    }
  };

  // --------------------------------------------------------------------------
  // 3. MOTOR DE MÚSICA ESTILO PIRATAS DEL CARIBE Y EFECTOS SONOROS (WEB AUDIO)
  // --------------------------------------------------------------------------
  class PirateAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.muted = false;
      this.playing = false;
      this.stepIndex = 0;
      this.nextNoteTime = 0;
      this.timerId = null;
      this.tempoStepSec = 0.132;

      // Composición original estilo aventura naval / Piratas del Caribe en Re menor (6/8)
      this.melody = [
        62, 65, 69, 69, null, 69,   69, 70, 72, 72, null, 72,
        72, 74, 70, 70, null, 69,   67, 65, 69, 62, null, null,
        62, 65, 69, 69, null, 69,   69, 70, 72, 72, null, 72,
        74, 76, 77, 74, 72, 70,     69, null, 67, 69, null, null,
        70, 72, 74, 74, null, 74,   74, 76, 77, 77, null, 74,
        72, 74, 72, 69, null, 65,   67, 69, 70, 69, 67, 65,
        67, 69, 70, 74, null, 70,   69, 67, 65, 62, null, 65,
        64, 65, 67, 69, 67, 64,     62, null, null, null, null, null
      ];

      this.bassRoots = [
        38, 38, 38, 38, 38, 38,  46, 46, 46, 46, 46, 46,
        48, 48, 48, 48, 48, 48,  38, 38, 38, 38, 38, 38,
        38, 38, 38, 38, 38, 38,  46, 46, 46, 46, 46, 46,
        43, 43, 43, 43, 43, 43,  45, 45, 45, 45, 45, 45,
        46, 46, 46, 46, 46, 46,  41, 41, 41, 41, 41, 41,
        48, 48, 48, 48, 48, 48,  38, 38, 38, 38, 38, 38,
        43, 43, 43, 43, 43, 43,  38, 38, 38, 38, 38, 38,
        45, 45, 45, 45, 45, 45,  38, 38, 38, 38, null, null
      ];

      this.harmony = [
        57, 62, 65, 57, 62, 65,  58, 62, 65, 58, 62, 65,
        60, 64, 67, 60, 64, 67,  57, 62, 65, 57, 62, 65,
        57, 62, 65, 57, 62, 65,  58, 62, 65, 58, 62, 65,
        55, 58, 62, 55, 58, 62,  57, 61, 64, 57, 61, 64,
        58, 62, 65, 58, 62, 65,  57, 60, 65, 57, 60, 65,
        60, 64, 67, 60, 64, 67,  57, 62, 65, 57, 62, 65,
        55, 58, 62, 55, 58, 62,  57, 62, 65, 57, 62, 65,
        57, 61, 64, 57, 61, 64,  57, 62, 65, 57, null, null
      ];
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.38;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.6;
      this.sfxGain.connect(this.masterGain);

      const bufferSize = this.ctx.sampleRate * 0.15;
      this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    setDifficultyTempo(levelIndex) {
      const speeds = [0.136, 0.128, 0.120];
      this.tempoStepSec = speeds[levelIndex] || 0.132;
    }

    startMusic() {
      this.init();
      if (!this.ctx || this.playing) return;
      this.playing = true;
      this.stepIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.05;
      this.timerId = setInterval(() => this.scheduler(), 35);
    }

    stopMusic() {
      this.playing = false;
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
      }
      return this.muted;
    }

    scheduler() {
      if (!this.playing || !this.ctx) return;
      while (this.nextNoteTime < this.ctx.currentTime + 0.16) {
        this.scheduleStep(this.stepIndex, this.nextNoteTime);
        this.nextNoteTime += this.tempoStepSec;
        this.stepIndex = (this.stepIndex + 1) % this.melody.length;
      }
    }

    scheduleStep(step, time) {
      const barStep = step % 6;
      const melNote = this.melody[step];
      const bassNote = this.bassRoots[step];
      const harmNote = this.harmony[step];

      if (melNote !== null) {
        const sustain = (this.melody[(step + 1) % this.melody.length] === null) ? this.tempoStepSec * 1.9 : this.tempoStepSec * 0.92;
        this.playBrassVoice(this.midiToFreq(melNote), time, sustain, 0.18);
      }

      if (bassNote !== null) {
        const isAccent = barStep === 0 || barStep === 3;
        const bassVol = isAccent ? 0.24 : 0.13;
        const bassDur = isAccent ? this.tempoStepSec * 0.95 : this.tempoStepSec * 0.65;
        this.playTone(this.midiToFreq(bassNote), 'sawtooth', time, bassDur, bassVol, 380);
      }

      if (harmNote !== null) {
        this.playTone(this.midiToFreq(harmNote), 'triangle', time, this.tempoStepSec * 0.7, 0.08, 1600);
      }

      if (barStep === 0 || barStep === 3) {
        this.playTimpani(time, barStep === 0 ? 0.28 : 0.20);
      }
      if (barStep === 2 || barStep === 4 || barStep === 5) {
        this.playSnare(time, barStep === 2 ? 0.07 : 0.11);
      }
    }

    playBrassVoice(freq, time, duration, volume) {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 1.003, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, time);
      filter.frequency.exponentialRampToValueAtTime(1150, time + duration);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(volume, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + duration + 0.02);
      osc2.stop(time + duration + 0.02);
    }

    playTone(freq, type, time, duration, volume, cutoff = 1200) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(volume, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);

      osc.start(time);
      osc.stop(time + duration + 0.02);
    }

    playTimpani(time, volume) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, time);
      osc.frequency.exponentialRampToValueAtTime(48, time + 0.14);

      gain.gain.setValueAtTime(volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + 0.18);
    }

    playSnare(time, volume) {
      if (!this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.07);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      src.start(time);
      src.stop(time + 0.08);
    }

    playSfxTone(freqStart, freqEnd, type, duration, volume = 0.25) {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playJump() { this.playSfxTone(240, 560, 'triangle', 0.13, 0.18); }
    playThrow() { this.playSfxTone(440, 170, 'triangle', 0.11, 0.22); }
    playBean() { this.playSfxTone(520, 780, 'sine', 0.09, 0.16); }

    playCoin() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.playSfxAt(987, 'triangle', t, 0.06, 0.16);
      this.playSfxAt(1318, 'triangle', t + 0.06, 0.12, 0.16);
    }

    playSeed() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [587, 740, 880, 1174].forEach((f, idx) => {
        this.playSfxAt(f, 'triangle', t + idx * 0.07, 0.18, 0.22);
      });
    }

    playHeart() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [523, 659, 784].forEach((f, idx) => {
        this.playSfxAt(f, 'sine', t + idx * 0.06, 0.16, 0.24);
      });
    }

    playEnemyHit() { this.playSfxTone(210, 75, 'sawtooth', 0.16, 0.22); }
    playHurt() { this.playSfxTone(190, 65, 'sawtooth', 0.28, 0.28); }

    playSecret() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [659, 622, 587, 784, 987].forEach((f, idx) => {
        this.playSfxAt(f, 'triangle', t + idx * 0.065, 0.14, 0.16);
      });
    }

    playUnlock() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [440, 554, 659, 880, 1108].forEach((f, idx) => {
        this.playSfxAt(f, 'triangle', t + idx * 0.08, 0.22, 0.18);
      });
    }

    playVictory() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [587, 659, 740, 880, 740, 880, 1174];
      notes.forEach((f, idx) => {
        this.playSfxAt(f, 'triangle', t + idx * 0.09, idx === notes.length - 1 ? 0.45 : 0.12, 0.2);
      });
    }

    playGameOver() {
      this.init();
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      [392, 349, 311, 261].forEach((f, idx) => {
        this.playSfxAt(f, 'sawtooth', t + idx * 0.16, 0.25, 0.18);
      });
    }

    playClick() { this.playSfxTone(660, 880, 'triangle', 0.05, 0.12); }

    playSfxAt(freq, type, time, duration, volume) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(volume, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
  }

  // --------------------------------------------------------------------------
  // 4. DEFINICIÓN MODULAR DE MUNDOS Y NIVELES (FÁCIL, MEDIO, DIFÍCIL)
  // --------------------------------------------------------------------------
  const LEVELS = [
    {
      id: 'forest-1',
      number: 1,
      difficulty: 'FÁCIL',
      diffClass: 'diff-easy',
      name: 'El Bosque Encantado del Cacao',
      shortName: 'Bosque Encantado',
      worldWidth: 2600,
      worldHeight: 360,
      requiredSeeds: 3,
      theme: {
        skyTop: '#4e734e',
        skyMid: '#92aa70',
        skyBottom: '#efe0b7',
        cloud: 'rgba(255, 248, 228, 0.36)',
        mountainFar: '#536746',
        mountainNear: '#3b4e2b',
        treeSilhouette: '#2b3c1c',
        groundTop: '#6e843f',
        groundDirt: '#5d321a',
        wood: '#945429',
        woodDark: '#4f2812'
      },
      playerStart: { x: 64, y: 260 },
      sanctuary: { x: 2440, y: 204, w: 72, h: 96 },
      platforms: [
        { x: 0, y: 300, w: 680, h: 60, style: 'earth' },
        { x: 750, y: 300, w: 620, h: 60, style: 'earth' },
        { x: 1450, y: 300, w: 510, h: 60, style: 'earth' },
        { x: 2040, y: 300, w: 560, h: 60, style: 'earth' },

        { x: 240, y: 245, w: 110, h: 16, style: 'wood', oneWay: true },
        { x: 400, y: 200, w: 120, h: 16, style: 'wood', oneWay: true },
        { x: 560, y: 245, w: 96, h: 16, style: 'wood', oneWay: true },

        { x: 675, y: 265, w: 80, h: 14, style: 'wood', oneWay: true },

        { x: 840, y: 242, w: 110, h: 16, style: 'wood', oneWay: true },
        { x: 990, y: 190, w: 130, h: 16, style: 'wood', oneWay: true },
        { x: 1155, y: 145, w: 125, h: 16, style: 'wood', oneWay: true },
        { x: 960, y: 105, w: 130, h: 16, style: 'wood', oneWay: true },

        { x: 1355, y: 255, w: 95, h: 16, style: 'wood', oneWay: true },
        { x: 1550, y: 240, w: 130, h: 18, style: 'stone' },
        { x: 1715, y: 192, w: 120, h: 16, style: 'wood', oneWay: true },
        { x: 1860, y: 240, w: 100, h: 16, style: 'wood', oneWay: true },

        { x: 1965, y: 255, w: 80, h: 14, style: 'wood', oneWay: true },
        { x: 2130, y: 242, w: 120, h: 16, style: 'wood', oneWay: true },
        { x: 2270, y: 195, w: 110, h: 16, style: 'wood', oneWay: true }
      ],
      movingPlatforms: [],
      crumblingPlatforms: [],
      hazards: [
        { x: 1060, y: 288, w: 56, h: 12, kind: 'thorns' },
        { x: 1730, y: 288, w: 64, h: 12, kind: 'thorns' }
      ],
      enemies: [
        { type: 'beetle', x: 460, y: 278, minX: 340, maxX: 640, speed: 58 },
        { type: 'slime', x: 890, y: 282, minX: 770, maxX: 1020, speed: 52 },
        { type: 'beetle', x: 1220, y: 278, minX: 1140, maxX: 1340, speed: 64 },
        { type: 'slime', x: 1590, y: 222, minX: 1555, maxX: 1665, speed: 46 },
        { type: 'beetle', x: 2220, y: 278, minX: 2070, maxX: 2380, speed: 68 }
      ],
      collectibles: [
        { type: 'seed', x: 452, y: 164 },
        { type: 'seed', x: 1208, y: 110 },
        { type: 'seed', x: 2318, y: 160 },

        { type: 'bean', x: 275, y: 218 },
        { type: 'bean', x: 315, y: 218 },
        { type: 'bean', x: 600, y: 218 },
        { type: 'bean', x: 880, y: 214 },
        { type: 'bean', x: 1045, y: 162 },
        { type: 'bean', x: 1590, y: 210 },
        { type: 'bean', x: 1765, y: 162 },
        { type: 'bean', x: 2170, y: 214 },

        { type: 'coin', x: 185, y: 272 },
        { type: 'coin', x: 705, y: 236 },
        { type: 'coin', x: 1395, y: 226 },
        { type: 'coin', x: 1995, y: 226 },
        { type: 'coin', x: 2205, y: 214 },

        { type: 'coin', x: 985, y: 74 },
        { type: 'coin', x: 1020, y: 74 },
        { type: 'heart', x: 1055, y: 74 },

        { type: 'bean', x: 1900, y: 210 },
        { type: 'coin', x: 1925, y: 210 }
      ],
      secretZones: [
        {
          id: 'secret-canopy',
          x: 950, y: 55, w: 150, h: 60,
          label: '¡Copa Secreta del Cacao!',
          bonus: 250
        }
      ],
      decorations: [
        { type: 'cacaoTree', x: 120, y: 300, scale: 1.1 },
        { type: 'broadleaf', x: 165, y: 300 },
        { type: 'flower', x: 200, y: 300 },
        { type: 'mushroom', x: 268, y: 300 },
        { type: 'rock', x: 320, y: 300 },
        { type: 'bush', x: 430, y: 300 },
        { type: 'cacaoTree', x: 520, y: 300, scale: 1.0 },
        { type: 'flower', x: 810, y: 300 },
        { type: 'bush', x: 930, y: 300 },
        { type: 'mushroom', x: 1125, y: 300 },
        { type: 'cacaoTree', x: 1180, y: 300, scale: 1.25 },
        { type: 'totem', x: 1490, y: 300 },
        { type: 'broadleaf', x: 1530, y: 300 },
        { type: 'flower', x: 1660, y: 300 },
        { type: 'cacaoTree', x: 1850, y: 300, scale: 1.05 },
        { type: 'rock', x: 2110, y: 300 },
        { type: 'mushroom', x: 2185, y: 300 },
        { type: 'bush', x: 2290, y: 300 },
        { type: 'cacaoTree', x: 2360, y: 300, scale: 1.15 }
      ]
    },

    {
      id: 'ruins-2',
      number: 2,
      difficulty: 'MEDIO',
      diffClass: 'diff-medium',
      name: 'Ruinas de Terracota y Puentes',
      shortName: 'Ruinas Terracota',
      worldWidth: 3000,
      worldHeight: 360,
      requiredSeeds: 4,
      theme: {
        skyTop: '#6e3d2c',
        skyMid: '#b56c45',
        skyBottom: '#eec88e',
        cloud: 'rgba(255, 224, 184, 0.28)',
        mountainFar: '#6c3a29',
        mountainNear: '#4d2719',
        treeSilhouette: '#361f12',
        groundTop: '#a45435',
        groundDirt: '#522817',
        wood: '#945b30',
        woodDark: '#4d2b13'
      },
      playerStart: { x: 58, y: 250 },
      sanctuary: { x: 2845, y: 194, w: 72, h: 96 },
      platforms: [
        { x: 0, y: 300, w: 460, h: 60, style: 'stone' },
        { x: 550, y: 285, w: 320, h: 75, style: 'stone' },
        { x: 1120, y: 295, w: 440, h: 65, style: 'stone' },
        { x: 1820, y: 290, w: 420, h: 70, style: 'stone' },
        { x: 2510, y: 290, w: 490, h: 70, style: 'stone' },

        { x: 220, y: 242, w: 100, h: 16, style: 'wood', oneWay: true },
        { x: 355, y: 192, w: 100, h: 16, style: 'wood', oneWay: true },

        { x: 640, y: 228, w: 120, h: 16, style: 'wood', oneWay: true },
        { x: 750, y: 170, w: 115, h: 16, style: 'wood', oneWay: true },

        { x: 1240, y: 235, w: 160, h: 16, style: 'wood', oneWay: true },
        { x: 1360, y: 178, w: 125, h: 16, style: 'wood', oneWay: true },
        { x: 1510, y: 130, w: 115, h: 16, style: 'wood', oneWay: true },

        { x: 1910, y: 230, w: 115, h: 16, style: 'wood', oneWay: true },
        { x: 2050, y: 175, w: 115, h: 16, style: 'wood', oneWay: true },

        { x: 2600, y: 230, w: 110, h: 16, style: 'wood', oneWay: true },
        { x: 2720, y: 180, w: 100, h: 16, style: 'wood', oneWay: true }
      ],
      movingPlatforms: [
        { x: 895, y: 265, w: 96, h: 16, minX: 895, maxX: 1015, speed: 68, axis: 'x' },
        { x: 1585, y: 265, w: 96, h: 16, minX: 1585, maxX: 1715, speed: 78, axis: 'x' },
        { x: 2270, y: 260, w: 92, h: 16, minX: 2270, maxX: 2405, speed: 84, axis: 'x' }
      ],
      crumblingPlatforms: [
        { x: 470, y: 270, w: 72, h: 16 },
        { x: 1475, y: 255, w: 74, h: 16 },
        { x: 2180, y: 245, w: 74, h: 16 }
      ],
      hazards: [
        { x: 600, y: 273, w: 56, h: 12, kind: 'thorns' },
        { x: 1190, y: 283, w: 64, h: 12, kind: 'thorns' },
        { x: 1980, y: 278, w: 70, h: 12, kind: 'thorns' },
        { x: 2660, y: 278, w: 56, h: 12, kind: 'thorns' }
      ],
      enemies: [
        { type: 'beetle', x: 300, y: 278, minX: 170, maxX: 430, speed: 78 },
        { type: 'slime', x: 740, y: 267, minX: 670, maxX: 850, speed: 70 },
        { type: 'bat', x: 1010, y: 175, minX: 920, maxX: 1120, speed: 74, ampY: 22 },
        { type: 'beetle', x: 1360, y: 273, minX: 1270, maxX: 1530, speed: 88 },
        { type: 'slime', x: 1870, y: 272, minX: 1830, maxX: 1965, speed: 74 },
        { type: 'bat', x: 2350, y: 168, minX: 2250, maxX: 2460, speed: 86, ampY: 26 },
        { type: 'beetle', x: 2590, y: 268, minX: 2520, maxX: 2645, speed: 82 }
      ],
      collectibles: [
        { type: 'seed', x: 398, y: 156 },
        { type: 'seed', x: 800, y: 134 },
        { type: 'seed', x: 2100, y: 138 },
        { type: 'seed', x: 2762, y: 144 },

        { type: 'bean', x: 262, y: 212 },
        { type: 'coin', x: 500, y: 236 },
        { type: 'bean', x: 690, y: 198 },
        { type: 'coin', x: 950, y: 226 },
        { type: 'bean', x: 1305, y: 205 },
        { type: 'bean', x: 1415, y: 148 },
        { type: 'coin', x: 1640, y: 226 },
        { type: 'bean', x: 1960, y: 198 },
        { type: 'coin', x: 2340, y: 220 },
        { type: 'bean', x: 2645, y: 200 },

        { type: 'coin', x: 1535, y: 98 },
        { type: 'coin', x: 1565, y: 98 },
        { type: 'heart', x: 1595, y: 98 }
      ],
      secretZones: [
        {
          id: 'secret-ruin-vault',
          x: 1500, y: 82, w: 135, h: 66,
          label: '¡Altar Secreto de Terracota!',
          bonus: 350
        }
      ],
      decorations: [
        { type: 'totem', x: 110, y: 300 },
        { type: 'bush', x: 155, y: 300 },
        { type: 'cacaoTree', x: 210, y: 300, scale: 1.05 },
        { type: 'mushroom', x: 375, y: 300 },
        { type: 'rock', x: 580, y: 285 },
        { type: 'broadleaf', x: 700, y: 285 },
        { type: 'totem', x: 1150, y: 295 },
        { type: 'cacaoTree', x: 1440, y: 295, scale: 1.15 },
        { type: 'rock', x: 1850, y: 290 },
        { type: 'bush', x: 2070, y: 290 },
        { type: 'totem', x: 2545, y: 290 },
        { type: 'mushroom', x: 2720, y: 290 },
        { type: 'cacaoTree', x: 2770, y: 290, scale: 1.1 }
      ]
    },

    {
      id: 'summit-3',
      number: 3,
      difficulty: 'DIFÍCIL',
      diffClass: 'diff-hard',
      name: 'Cumbre del Santuario Oscuro',
      shortName: 'Cumbre Oscura',
      worldWidth: 3400,
      worldHeight: 360,
      requiredSeeds: 5,
      theme: {
        skyTop: '#2c1f3b',
        skyMid: '#6b3b4e',
        skyBottom: '#d9985e',
        cloud: 'rgba(235, 185, 165, 0.22)',
        mountainFar: '#3e2942',
        mountainNear: '#271929',
        treeSilhouette: '#1c121e',
        groundTop: '#7a523c',
        groundDirt: '#361b12',
        wood: '#7e4825',
        woodDark: '#3f1e0b'
      },
      playerStart: { x: 54, y: 250 },
      sanctuary: { x: 3250, y: 184, w: 72, h: 96 },
      platforms: [
        { x: 0, y: 300, w: 360, h: 60, style: 'stone' },
        { x: 640, y: 290, w: 330, h: 70, style: 'stone' },
        { x: 1270, y: 290, w: 360, h: 70, style: 'stone' },
        { x: 2040, y: 290, w: 380, h: 70, style: 'stone' },
        { x: 2820, y: 280, w: 580, h: 80, style: 'stone' },

        { x: 210, y: 242, w: 96, h: 16, style: 'wood', oneWay: true },
        { x: 330, y: 188, w: 96, h: 16, style: 'wood', oneWay: true },

        { x: 720, y: 230, w: 100, h: 16, style: 'wood', oneWay: true },
        { x: 845, y: 174, w: 105, h: 16, style: 'wood', oneWay: true },
        { x: 710, y: 120, w: 115, h: 16, style: 'wood', oneWay: true },

        { x: 1345, y: 228, w: 100, h: 16, style: 'wood', oneWay: true },
        { x: 1475, y: 170, w: 105, h: 16, style: 'wood', oneWay: true },

        { x: 2120, y: 228, w: 105, h: 16, style: 'wood', oneWay: true },
        { x: 2255, y: 168, w: 110, h: 16, style: 'wood', oneWay: true },

        { x: 2900, y: 220, w: 105, h: 16, style: 'wood', oneWay: true },
        { x: 3040, y: 165, w: 105, h: 16, style: 'wood', oneWay: true }
      ],
      movingPlatforms: [
        { x: 455, y: 262, w: 84, h: 16, minX: 455, maxX: 550, speed: 92, axis: 'x' },
        { x: 1010, y: 260, w: 86, h: 16, minX: 1010, maxX: 1170, speed: 98, axis: 'x' },
        { x: 1765, y: 255, w: 88, h: 16, minX: 1765, maxX: 1940, speed: 106, axis: 'x' },
        { x: 2550, y: 250, w: 86, h: 16, minX: 2550, maxX: 2720, speed: 112, axis: 'x' }
      ],
      crumblingPlatforms: [
        { x: 370, y: 274, w: 68, h: 16 },
        { x: 1650, y: 265, w: 76, h: 16 },
        { x: 2445, y: 262, w: 76, h: 16 }
      ],
      hazards: [
        { x: 670, y: 278, w: 64, h: 12, kind: 'thorns' },
        { x: 885, y: 278, w: 64, h: 12, kind: 'thorns' },
        { x: 1380, y: 278, w: 72, h: 12, kind: 'thorns' },
        { x: 2150, y: 278, w: 80, h: 12, kind: 'thorns' },
        { x: 2935, y: 268, w: 76, h: 12, kind: 'thorns' },
        { x: 3090, y: 268, w: 76, h: 12, kind: 'thorns' }
      ],
      enemies: [
        { type: 'beetle', x: 250, y: 278, minX: 140, maxX: 340, speed: 92 },
        { type: 'bat', x: 520, y: 170, minX: 430, maxX: 640, speed: 94, ampY: 26 },
        { type: 'slime', x: 790, y: 272, minX: 745, maxX: 870, speed: 84 },
        { type: 'bat', x: 1120, y: 165, minX: 1000, maxX: 1260, speed: 102, ampY: 30 },
        { type: 'beetle', x: 1520, y: 268, minX: 1465, maxX: 1610, speed: 98 },
        { type: 'bat', x: 1870, y: 162, minX: 1760, maxX: 2010, speed: 108, ampY: 28 },
        { type: 'slime', x: 2300, y: 272, minX: 2245, maxX: 2395, speed: 90 },
        { type: 'bat', x: 2660, y: 158, minX: 2540, maxX: 2780, speed: 110, ampY: 30 },
        { type: 'beetle', x: 3040, y: 258, minX: 3020, maxX: 3075, speed: 60 },
        { type: 'beetle', x: 2860, y: 258, minX: 2830, maxX: 2925, speed: 82 }
      ],
      collectibles: [
        { type: 'seed', x: 370, y: 152 },
        { type: 'seed', x: 890, y: 138 },
        { type: 'seed', x: 1520, y: 134 },
        { type: 'seed', x: 2305, y: 132 },
        { type: 'seed', x: 3088, y: 130 },

        { type: 'bean', x: 250, y: 212 },
        { type: 'coin', x: 495, y: 225 },
        { type: 'bean', x: 765, y: 200 },
        { type: 'coin', x: 1080, y: 222 },
        { type: 'bean', x: 1390, y: 198 },
        { type: 'coin', x: 1845, y: 216 },
        { type: 'bean', x: 2165, y: 198 },
        { type: 'coin', x: 2630, y: 214 },
        { type: 'bean', x: 2945, y: 190 },

        { type: 'coin', x: 730, y: 88 },
        { type: 'coin', x: 765, y: 88 },
        { type: 'heart', x: 800, y: 88 }
      ],
      secretZones: [
        {
          id: 'secret-obsidian',
          x: 700, y: 72, w: 135, h: 66,
          label: '¡Cámara Oculta de la Cumbre!',
          bonus: 500
        }
      ],
      decorations: [
        { type: 'totem', x: 100, y: 300 },
        { type: 'broadleaf', x: 185, y: 300 },
        { type: 'cacaoTree', x: 280, y: 300, scale: 1.0 },
        { type: 'mushroom', x: 750, y: 290 },
        { type: 'rock', x: 790, y: 290 },
        { type: 'totem', x: 1300, y: 290 },
        { type: 'bush', x: 1480, y: 290 },
        { type: 'cacaoTree', x: 1560, y: 290, scale: 1.1 },
        { type: 'totem', x: 2080, y: 290 },
        { type: 'mushroom', x: 2290, y: 290 },
        { type: 'rock', x: 2850, y: 280 },
        { type: 'broadleaf', x: 3125, y: 280 },
        { type: 'cacaoTree', x: 3180, y: 280, scale: 1.2 }
      ]
    }
  ];

  // --------------------------------------------------------------------------
  // 5. UTILIDADES DE COLISIÓN
  // --------------------------------------------------------------------------
  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // --------------------------------------------------------------------------
  // 6. CLASE PRINCIPAL DEL VIDEOJUEGO
  // --------------------------------------------------------------------------
  class ChokitoGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = true;

      this.portraitCanvas = document.getElementById('chokito-portrait');
      this.portraitCtx = this.portraitCanvas.getContext('2d');
      this.portraitCtx.imageSmoothingEnabled = true;

      this.audio = new PirateAudioEngine();

      this.state = 'START'; // START | PLAYING | PAUSED | VICTORY | GAMEOVER
      this.selectedLevelIndex = 0;
      this.currentLevel = null;

      this.player = null;
      this.platforms = [];
      this.movingPlatforms = [];
      this.crumblingPlatforms = [];
      this.hazards = [];
      this.enemies = [];
      this.collectibles = [];
      this.projectiles = [];
      this.particles = [];
      this.secretZones = [];
      this.decorations = [];

      this.score = 0;
      this.beans = 0;
      this.coins = 0;
      this.seedsCollected = 0;
      this.secretsFound = 0;
      this.cameraX = 0;
      this.timeElapsed = 0;
      this.sanctuaryUnlocked = false;
      this.victoryTimer = 0;
      this.toastTimer = 0;

      this.keys = {};
      this.touch = { left: false, right: false, jump: false, attack: false };
      this.jumpPressedPrev = false;
      this.attackPressedPrev = false;

      this.lastTimestamp = performance.now();

      this.bindUI();
      this.bindInput();
      this.detectTouchDevice();
      this.loadPreviewLevel(0);

      requestAnimationFrame((ts) => this.loop(ts));
    }

    bindUI() {
      this.dom = {
        hudLives: document.getElementById('hud-lives'),
        hudSeeds: document.getElementById('hud-seeds'),
        hudBeans: document.getElementById('hud-beans'),
        hudCoins: document.getElementById('hud-coins'),
        hudScore: document.getElementById('hud-score'),
        hudLevelName: document.getElementById('hud-level-name'),
        hudDiffPill: document.getElementById('hud-difficulty-pill'),
        hudProgressFill: document.getElementById('hud-progress-fill'),
        hudProgressMarker: document.getElementById('hud-progress-marker'),
        toast: document.getElementById('toast-banner'),

        screenStart: document.getElementById('screen-start'),
        screenInstructions: document.getElementById('screen-instructions'),
        screenPause: document.getElementById('screen-pause'),
        screenVictory: document.getElementById('screen-victory'),
        screenGameOver: document.getElementById('screen-gameover'),

        btnPlay: document.getElementById('btn-play'),
        btnInstructions: document.getElementById('btn-instructions'),
        btnCloseInstructions: document.getElementById('btn-close-instructions'),
        btnPause: document.getElementById('btn-pause'),
        btnMute: document.getElementById('btn-mute'),
        btnTouchToggle: document.getElementById('btn-touch-toggle'),
        btnResume: document.getElementById('btn-resume'),
        btnPauseRestart: document.getElementById('btn-pause-restart'),
        btnPauseMenu: document.getElementById('btn-pause-menu'),
        btnNextLevel: document.getElementById('btn-next-level'),
        btnVictoryReplay: document.getElementById('btn-victory-replay'),
        btnVictoryMenu: document.getElementById('btn-victory-menu'),
        btnRetry: document.getElementById('btn-retry'),
        btnGameOverMenu: document.getElementById('btn-gameover-menu'),

        touchControls: document.getElementById('touch-controls')
      };

      document.querySelectorAll('.diff-card').forEach((card) => {
        card.addEventListener('click', () => {
          this.audio.playClick();
          document.querySelectorAll('.diff-card').forEach((c) => c.classList.remove('active'));
          card.classList.add('active');
          this.selectedLevelIndex = Number(card.dataset.level) || 0;
          this.loadPreviewLevel(this.selectedLevelIndex);
        });
      });

      this.dom.btnPlay.addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.selectedLevelIndex);
      });

      this.dom.btnInstructions.addEventListener('click', () => {
        this.audio.playClick();
        this.dom.screenInstructions.classList.remove('hidden');
      });

      this.dom.btnCloseInstructions.addEventListener('click', () => {
        this.audio.playClick();
        this.dom.screenInstructions.classList.add('hidden');
      });

      this.dom.btnPause.addEventListener('click', () => this.togglePause());
      this.dom.btnResume.addEventListener('click', () => this.togglePause());

      this.dom.btnMute.addEventListener('click', () => {
        const muted = this.audio.toggleMute();
        this.dom.btnMute.textContent = muted ? '🔇' : '🔊';
      });

      this.dom.btnTouchToggle.addEventListener('click', () => {
        this.dom.touchControls.classList.toggle('touch-hidden');
      });

      this.dom.btnPauseRestart.addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.selectedLevelIndex);
      });

      this.dom.btnPauseMenu.addEventListener('click', () => {
        this.audio.playClick();
        this.returnToMenu();
      });

      this.dom.btnNextLevel.addEventListener('click', () => {
        this.audio.playClick();
        const nextIdx = Math.min(LEVELS.length - 1, this.selectedLevelIndex + 1);
        this.selectedLevelIndex = nextIdx;
        this.startLevel(nextIdx);
      });

      this.dom.btnVictoryReplay.addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.selectedLevelIndex);
      });

      this.dom.btnVictoryMenu.addEventListener('click', () => {
        this.audio.playClick();
        this.returnToMenu();
      });

      this.dom.btnRetry.addEventListener('click', () => {
        this.audio.playClick();
        this.startLevel(this.selectedLevelIndex);
      });

      this.dom.btnGameOverMenu.addEventListener('click', () => {
        this.audio.playClick();
        this.returnToMenu();
      });
    }

    detectTouchDevice() {
      const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      if (isTouch) {
        this.dom.touchControls.classList.remove('touch-hidden');
      }
    }

    bindInput() {
      window.addEventListener('keydown', (e) => {
        const code = e.code;
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
          e.preventDefault();
        }
        this.keys[code] = true;

        if (code === 'KeyP' && (this.state === 'PLAYING' || this.state === 'PAUSED')) {
          this.togglePause();
        }
        if (code === 'KeyM') {
          const muted = this.audio.toggleMute();
          this.dom.btnMute.textContent = muted ? '🔇' : '🔊';
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });

      window.addEventListener('blur', () => {
        this.keys = {};
        this.touch.left = this.touch.right = this.touch.jump = this.touch.attack = false;
      });

      const bindTouchBtn = (id, prop) => {
        const btn = document.getElementById(id);
        const setActive = (val) => {
          this.touch[prop] = val;
          btn.classList.toggle('pressed', val);
        };
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          setActive(true);
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => {
          btn.addEventListener(ev, () => setActive(false));
        });
      };

      bindTouchBtn('touch-left', 'left');
      bindTouchBtn('touch-right', 'right');
      bindTouchBtn('touch-jump', 'jump');
      bindTouchBtn('touch-attack', 'attack');
    }

    loadPreviewLevel(index) {
      const def = LEVELS[index] || LEVELS[0];
      this.currentLevel = def;
      this.platforms = def.platforms.map((p) => ({ ...p }));
      this.movingPlatforms = def.movingPlatforms.map((m) => ({ ...m, vx: m.speed, prevX: m.x, prevY: m.y }));
      this.crumblingPlatforms = def.crumblingPlatforms.map((c) => ({ ...c, state: 'idle', timer: 0, offsetY: 0 }));
      this.hazards = def.hazards.map((h) => ({ ...h }));
      this.decorations = def.decorations.map((d) => ({ ...d }));
      this.secretZones = def.secretZones.map((s) => ({ ...s, found: false, alpha: 1 }));
      this.collectibles = def.collectibles.map((c, idx) => ({ ...c, id: idx, collected: false, bobOffset: idx * 0.7 }));
      this.enemies = def.enemies.map((e) => this.createEnemy(e));
      this.player = this.createPlayer(def.playerStart);
      this.cameraX = 0;
      this.updateHUD();
    }

    startLevel(index) {
      this.selectedLevelIndex = index;
      this.loadPreviewLevel(index);

      this.score = 0;
      this.beans = 0;
      this.coins = 0;
      this.seedsCollected = 0;
      this.secretsFound = 0;
      this.projectiles = [];
      this.particles = [];
      this.sanctuaryUnlocked = false;
      this.victoryTimer = 0;
      this.toastTimer = 0;

      this.hideAllScreens();
      this.state = 'PLAYING';
      this.updateHUD();

      this.audio.setDifficultyTempo(index);
      this.audio.startMusic();
      this.showToast(`Nivel ${this.currentLevel.number} (${this.currentLevel.difficulty}): ¡Reúne ${this.currentLevel.requiredSeeds} semillas!`, 3.2);
    }

    createPlayer(start) {
      return {
        x: start.x,
        y: start.y,
        w: 24,
        h: 38,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: false,
        wasOnGround: false,
        coyoteTimer: 0,
        jumpBuffer: 0,
        lives: 3,
        maxLives: 3,
        invulnTimer: 0,
        throwCooldown: 0,
        throwAnimTimer: 0,
        walkTime: 0,
        animTime: 0,
        running: false,
        ridingPlatform: null,
        celebrating: false,
        squashX: 1,
        squashY: 1
      };
    }

    createEnemy(def) {
      const sizes = {
        beetle: { w: 28, h: 20, hp: 1 },
        slime: { w: 28, h: 18, hp: 1 },
        bat: { w: 32, h: 18, hp: 1 }
      };
      const meta = sizes[def.type] || sizes.beetle;
      return {
        ...def,
        w: meta.w,
        h: meta.h,
        hp: meta.hp,
        baseY: def.y,
        vx: def.speed,
        facing: 1,
        alive: true,
        animPhase: Math.random() * 6.28,
        hopTimer: Math.random() * 1.4
      };
    }

    hideAllScreens() {
      this.dom.screenStart.classList.add('hidden');
      this.dom.screenInstructions.classList.add('hidden');
      this.dom.screenPause.classList.add('hidden');
      this.dom.screenVictory.classList.add('hidden');
      this.dom.screenGameOver.classList.add('hidden');
    }

    returnToMenu() {
      this.state = 'START';
      this.audio.stopMusic();
      this.hideAllScreens();
      this.dom.screenStart.classList.remove('hidden');
      this.loadPreviewLevel(this.selectedLevelIndex);
    }

    togglePause() {
      if (this.state === 'PLAYING') {
        this.state = 'PAUSED';
        this.audio.stopMusic();
        this.dom.screenPause.classList.remove('hidden');
      } else if (this.state === 'PAUSED') {
        this.state = 'PLAYING';
        this.dom.screenPause.classList.add('hidden');
        this.audio.startMusic();
      }
    }

    showToast(text, duration = 2.4) {
      this.dom.toast.textContent = text;
      this.dom.toast.classList.remove('hidden');
      this.toastTimer = duration;
    }

    loop(ts) {
      const dt = Math.min(0.033, Math.max(0.001, (ts - this.lastTimestamp) / 1000));
      this.lastTimestamp = ts;
      this.timeElapsed += dt;

      if (this.state === 'PLAYING') {
        this.update(dt);
      } else if (this.state === 'VICTORY') {
        this.updateVictoryCelebration(dt);
      }

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.dom.toast.classList.add('hidden');
        }
      }

      this.render();
      if (this.state === 'START') {
        this.renderPortrait();
      }

      requestAnimationFrame((nextTs) => this.loop(nextTs));
    }

    update(dt) {
      this.updateMovingPlatforms(dt);
      this.updateCrumblingPlatforms(dt);
      this.updatePlayer(dt);
      this.updateProjectiles(dt);
      this.updateEnemies(dt);
      this.updateCollectibles();
      this.updateSecrets(dt);
      this.updateParticles(dt);
      this.checkSanctuary();

      const targetCamX = clamp(
        this.player.x + this.player.w / 2 - CANVAS_W * 0.38,
        0,
        this.currentLevel.worldWidth - CANVAS_W
      );
      this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 8.5);

      this.updateHUD();
    }

    updateMovingPlatforms(dt) {
      for (const mp of this.movingPlatforms) {
        mp.prevX = mp.x;
        mp.prevY = mp.y;
        mp.x += mp.vx * dt;
        if (mp.x <= mp.minX) {
          mp.x = mp.minX;
          mp.vx = Math.abs(mp.speed);
        } else if (mp.x >= mp.maxX) {
          mp.x = mp.maxX;
          mp.vx = -Math.abs(mp.speed);
        }
      }
    }

    updateCrumblingPlatforms(dt) {
      for (const cp of this.crumblingPlatforms) {
        if (cp.state === 'shaking') {
          cp.timer -= dt;
          cp.offsetY = Math.sin(this.timeElapsed * 55) * 1.5;
          if (cp.timer <= 0) {
            cp.state = 'fallen';
            cp.timer = 3.2;
            cp.offsetY = 0;
            this.spawnParticles(cp.x + cp.w / 2, cp.y + 8, PALETTE.beigeDark, 10);
          }
        } else if (cp.state === 'fallen') {
          cp.timer -= dt;
          if (cp.timer <= 0) {
            cp.state = 'idle';
          }
        }
      }
    }

    getSolidBoxesForFeet() {
      const boxes = [];
      for (const p of this.platforms) boxes.push(p);
      for (const mp of this.movingPlatforms) boxes.push({ ...mp, oneWay: true });
      for (const cp of this.crumblingPlatforms) {
        if (cp.state !== 'fallen') boxes.push({ ...cp, oneWay: true, isCrumble: true });
      }
      return boxes;
    }

    updatePlayer(dt) {
      const p = this.player;
      p.animTime += dt;
      if (p.invulnTimer > 0) p.invulnTimer -= dt;
      if (p.throwCooldown > 0) p.throwCooldown -= dt;
      if (p.throwAnimTimer > 0) p.throwAnimTimer -= dt;

      // Recuperación suave de squash & stretch
      p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
      p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

      if (p.onGround && p.ridingPlatform) {
        const dx = p.ridingPlatform.x - p.ridingPlatform.prevX;
        p.x += dx;
      }

      const moveLeft = this.keys.ArrowLeft || this.keys.KeyA || this.touch.left;
      const moveRight = this.keys.ArrowRight || this.keys.KeyD || this.touch.right;
      const sprint = this.keys.ShiftLeft || this.keys.ShiftRight;

      let dir = 0;
      if (moveLeft) dir -= 1;
      if (moveRight) dir += 1;

      if (dir !== 0) {
        p.facing = dir;
        p.walkTime += dt;
        const isRunning = Boolean(sprint || p.walkTime > 0.45);
        p.running = isRunning;
        const targetSpeed = (isRunning ? RUN_SPEED : WALK_SPEED) * dir;
        p.vx += (targetSpeed - p.vx) * Math.min(1, dt * 16);

        if (p.onGround && isRunning && Math.random() < 0.25) {
          this.particles.push({
            x: p.x + (dir > 0 ? 2 : p.w - 2),
            y: p.y + p.h - 2,
            vx: -dir * (20 + Math.random() * 25),
            vy: -14 - Math.random() * 18,
            life: 0.28,
            maxLife: 0.28,
            size: 2.8,
            color: PALETTE.beige
          });
        }
      } else {
        p.walkTime = 0;
        p.running = false;
        p.vx *= Math.pow(0.001, dt);
        if (Math.abs(p.vx) < 4) p.vx = 0;
      }

      const jumpHeld = this.keys.Space || this.keys.ArrowUp || this.keys.KeyW || this.touch.jump;
      const jumpJustPressed = jumpHeld && !this.jumpPressedPrev;
      this.jumpPressedPrev = jumpHeld;

      if (jumpJustPressed) {
        p.jumpBuffer = JUMP_BUFFER;
      } else if (p.jumpBuffer > 0) {
        p.jumpBuffer -= dt;
      }

      if (p.onGround) {
        p.coyoteTimer = COYOTE_TIME;
      } else if (p.coyoteTimer > 0) {
        p.coyoteTimer -= dt;
      }

      if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
        p.vy = JUMP_VELOCITY;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        p.ridingPlatform = null;
        p.squashX = 0.84;
        p.squashY = 1.18;
        this.audio.playJump();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, PALETTE.beige, 6);
      }

      if (!jumpHeld && p.vy < -180) {
        p.vy *= 0.9;
      }

      const attackHeld = this.keys.KeyX || this.touch.attack;
      const attackJustPressed = attackHeld && !this.attackPressedPrev;
      this.attackPressedPrev = attackHeld;

      if (attackJustPressed && p.throwCooldown <= 0) {
        this.throwCacaoBall();
      }

      p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);

      p.x += p.vx * dt;
      p.x = clamp(p.x, 0, this.currentLevel.worldWidth - p.w);

      for (const plat of this.platforms) {
        if (plat.oneWay) continue;
        if (aabbOverlap(p, plat)) {
          if (p.vx > 0) p.x = plat.x - p.w;
          else if (p.vx < 0) p.x = plat.x + plat.w;
          p.vx = 0;
        }
      }

      const prevBottom = p.y + p.h;
      p.wasOnGround = p.onGround;
      p.y += p.vy * dt;
      p.onGround = false;
      p.ridingPlatform = null;

      const surfaces = this.getSolidBoxesForFeet();
      for (const s of surfaces) {
        if (!aabbOverlap(p, s)) continue;

        if (s.oneWay) {
          if (p.vy >= 0 && prevBottom <= s.y + 8) {
            p.y = s.y - p.h;
            p.vy = 0;
            p.onGround = true;
            if (s.minX !== undefined) p.ridingPlatform = s;
            if (s.isCrumble && s.state === 'idle') {
              s.state = 'shaking';
              s.timer = 0.62;
            }
          }
        } else {
          if (p.vy > 0) {
            p.y = s.y - p.h;
            p.vy = 0;
            p.onGround = true;
          } else if (p.vy < 0) {
            p.y = s.y + s.h;
            p.vy = 0;
          }
        }
      }

      if (!p.wasOnGround && p.onGround) {
        p.squashX = 1.18;
        p.squashY = 0.84;
      }

      for (const haz of this.hazards) {
        if (aabbOverlap(p, haz)) {
          this.damagePlayer(1, haz.x + haz.w / 2);
          break;
        }
      }

      if (p.y > this.currentLevel.worldHeight + 40) {
        this.damagePlayer(1, p.x, true);
      }
    }

    throwCacaoBall() {
      const p = this.player;
      p.throwCooldown = THROW_COOLDOWN;
      p.throwAnimTimer = 0.2;
      this.audio.playThrow();

      this.projectiles.push({
        x: p.facing > 0 ? p.x + p.w - 2 : p.x - 14,
        y: p.y + 14,
        w: 14,
        h: 14,
        vx: p.facing * 355,
        vy: -55,
        life: 1.4,
        rot: 0
      });
    }

    updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const b = this.projectiles[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += 320 * dt;
        b.life -= dt;
        b.rot += dt * 12;

        let remove = b.life <= 0 || b.x < this.cameraX - 40 || b.x > this.cameraX + CANVAS_W + 40;

        if (!remove) {
          for (const plat of this.platforms) {
            if (!plat.oneWay && aabbOverlap(b, plat)) {
              remove = true;
              this.spawnParticles(b.x + 7, b.y + 7, PALETTE.cacaoLight, 6);
              break;
            }
          }
        }

        if (!remove) {
          for (const enemy of this.enemies) {
            if (!enemy.alive) continue;
            if (aabbOverlap(b, enemy)) {
              enemy.hp -= 1;
              remove = true;
              if (enemy.hp <= 0) {
                enemy.alive = false;
                this.score += 120;
                this.audio.playEnemyHit();
                this.spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, PALETTE.gold, 14);
              }
              break;
            }
          }
        }

        if (remove) {
          this.projectiles.splice(i, 1);
        }
      }
    }

    updateEnemies(dt) {
      const p = this.player;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        e.animPhase += dt * 7;

        if (e.type === 'bat') {
          e.x += e.vx * dt;
          if (e.x <= e.minX) { e.x = e.minX; e.vx = Math.abs(e.speed); }
          if (e.x >= e.maxX) { e.x = e.maxX; e.vx = -Math.abs(e.speed); }
          e.y = e.baseY + Math.sin(e.animPhase * 0.7) * (e.ampY || 22);
          e.facing = e.vx >= 0 ? 1 : -1;
        } else {
          e.x += e.vx * dt;
          if (e.x <= e.minX) { e.x = e.minX; e.vx = Math.abs(e.speed); }
          if (e.x >= e.maxX) { e.x = e.maxX; e.vx = -Math.abs(e.speed); }
          e.facing = e.vx >= 0 ? 1 : -1;

          if (e.type === 'slime') {
            e.hopTimer += dt;
            e.y = e.baseY - Math.abs(Math.sin(e.hopTimer * 3.8)) * 10;
          }
        }

        if (aabbOverlap(p, e)) {
          const stomping = p.vy > 40 && (p.y + p.h - p.vy * dt) <= e.y + 10;
          if (stomping) {
            e.alive = false;
            p.vy = -310;
            this.score += 100;
            this.audio.playEnemyHit();
            this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, PALETTE.terracotta, 12);
          } else {
            this.damagePlayer(1, e.x + e.w / 2);
          }
        }
      }
    }

    damagePlayer(amount, sourceX, fellInPit = false) {
      const p = this.player;
      if (p.invulnTimer > 0 && !fellInPit) return;

      p.lives = Math.max(0, p.lives - amount);
      p.invulnTimer = INVULN_TIME;
      p.squashX = 1.2;
      p.squashY = 0.8;
      this.audio.playHurt();
      this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, PALETTE.terracotta, 12);

      if (p.lives <= 0) {
        this.triggerGameOver(fellInPit ? 'Chokito cayó por un abismo del bosque.' : 'Las criaturas agotaron la energía de Chokito.');
        return;
      }

      if (fellInPit) {
        const safePlat = this.findNearestSafePlatform(p.x);
        p.x = safePlat.x + 18;
        p.y = safePlat.y - p.h - 4;
        p.vx = 0;
        p.vy = 0;
        this.showToast('¡Cuidado con el abismo! -1 vida', 1.8);
      } else {
        const knockDir = p.x + p.w / 2 < sourceX ? -1 : 1;
        p.vx = knockDir * 175;
        p.vy = -245;
      }
    }

    findNearestSafePlatform(xPos) {
      let best = this.platforms[0];
      let bestDist = Infinity;
      for (const plat of this.platforms) {
        if (plat.oneWay) continue;
        const center = plat.x + plat.w / 2;
        if (center <= xPos + 60) {
          const dist = Math.abs(xPos - center);
          if (dist < bestDist) {
            bestDist = dist;
            best = plat;
          }
        }
      }
      return best;
    }

    updateCollectibles() {
      const p = this.player;
      for (const item of this.collectibles) {
        if (item.collected) continue;
        const box = { x: item.x, y: item.y, w: 24, h: 24 };
        if (!aabbOverlap(p, box)) continue;

        item.collected = true;

        if (item.type === 'seed') {
          this.seedsCollected += 1;
          this.score += 500;
          this.audio.playSeed();
          this.spawnParticles(item.x + 12, item.y + 12, PALETTE.goldBright, 16);

          if (!this.sanctuaryUnlocked && this.seedsCollected >= this.currentLevel.requiredSeeds) {
            this.sanctuaryUnlocked = true;
            this.audio.playUnlock();
            this.showToast('✦ ¡SANTUARIO DEL CACAO DESBLOQUEADO! Ve al portal final ✦', 3.4);
          } else {
            this.showToast(`¡Semilla Ancestral! (${this.seedsCollected}/${this.currentLevel.requiredSeeds})`, 1.8);
          }
        } else if (item.type === 'bean') {
          this.beans += 1;
          this.score += 50;
          this.audio.playBean();
          this.spawnParticles(item.x + 10, item.y + 10, PALETTE.cacaoSheen, 7);
        } else if (item.type === 'coin') {
          this.coins += 1;
          this.score += 100;
          this.audio.playCoin();
          this.spawnParticles(item.x + 10, item.y + 10, PALETTE.gold, 8);
        } else if (item.type === 'heart') {
          if (p.lives < p.maxLives) {
            p.lives += 1;
            this.showToast('♥ ¡Corazón de Cacao! +1 vida', 2.0);
          } else {
            this.score += 250;
            this.showToast('♥ Vida llena: +250 puntos extra', 2.0);
          }
          this.audio.playHeart();
          this.spawnParticles(item.x + 10, item.y + 10, PALETTE.terracotta, 12);
        }
      }
    }

    updateSecrets(dt) {
      const p = this.player;
      for (const sec of this.secretZones) {
        if (!sec.found && aabbOverlap(p, sec)) {
          sec.found = true;
          this.secretsFound += 1;
          this.score += sec.bonus || 250;
          this.audio.playSecret();
          this.showToast(`✨ ${sec.label} (+${sec.bonus} pts)`, 2.8);
          this.spawnParticles(sec.x + sec.w / 2, sec.y + sec.h / 2, PALETTE.oliveLight, 18);
        }
        if (sec.found && sec.alpha > 0) {
          sec.alpha = Math.max(0, sec.alpha - dt * 2.5);
        }
      }
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind !== 'ring') {
          pt.vy += 210 * dt;
        } else {
          pt.size += 58 * dt;
        }
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
    }

    spawnParticles(x, y, color, count) {
      // Aro expansivo ilustrado para destellos y derrotas
      if (count >= 10) {
        this.particles.push({
          x,
          y,
          vx: 0,
          vy: 0,
          life: 0.34,
          maxLife: 0.34,
          size: 5,
          color,
          kind: 'ring'
        });
      }
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 45 + Math.random() * 110;
        const isStar = count >= 10 && i % 3 === 0;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          life: 0.36 + Math.random() * 0.3,
          maxLife: 0.66,
          size: isStar ? 4.2 : 2.3 + Math.random() * 2.2,
          color,
          kind: isStar ? 'star' : 'dot'
        });
      }
    }

    checkSanctuary() {
      const s = this.currentLevel.sanctuary;
      const portalBox = { x: s.x + 16, y: s.y + 20, w: s.w - 32, h: s.h - 20 };
      if (!aabbOverlap(this.player, portalBox)) return;

      if (this.sanctuaryUnlocked) {
        this.triggerVictory();
      } else if (this.toastTimer <= 0) {
        const faltan = this.currentLevel.requiredSeeds - this.seedsCollected;
        this.showToast(`⛩ Faltan ${faltan} semilla(s) ancestral(es) para abrir el Santuario`, 2.0);
      }
    }

    triggerVictory() {
      this.state = 'VICTORY';
      this.player.celebrating = true;
      this.player.vx = 0;
      this.player.vy = 0;
      this.victoryTimer = 0;
      this.score += this.player.lives * 200;

      this.audio.stopMusic();
      this.audio.playVictory();
      this.spawnParticles(this.player.x + 12, this.player.y, PALETTE.goldBright, 26);

      const isLastLevel = this.selectedLevelIndex >= LEVELS.length - 1;
      document.getElementById('victory-title').textContent = isLastLevel
        ? '¡GRAN CAMPEÓN DEL CACAO!'
        : `¡NIVEL ${this.currentLevel.number} COMPLETADO!`;
      document.getElementById('victory-subtitle').textContent = isLastLevel
        ? 'Chokito restauró la energía ancestral en los tres mundos del cacao.'
        : `Chokito liberó "${this.currentLevel.name}". ¡Prepárate para el siguiente reto!`;

      document.getElementById('vic-score').textContent = String(this.score);
      document.getElementById('vic-seeds').textContent = `${this.seedsCollected} / ${this.currentLevel.requiredSeeds}`;
      document.getElementById('vic-beans').textContent = String(this.beans);
      document.getElementById('vic-coins').textContent = String(this.coins);
      document.getElementById('vic-secrets').textContent = `${this.secretsFound} / ${this.secretZones.length}`;

      this.dom.btnNextLevel.classList.toggle('hidden', isLastLevel);

      setTimeout(() => {
        if (this.state === 'VICTORY') {
          this.dom.screenVictory.classList.remove('hidden');
        }
      }, 950);
    }

    updateVictoryCelebration(dt) {
      this.victoryTimer += dt;
      this.updateParticles(dt);
      if (Math.random() < 0.25) {
        this.spawnParticles(
          this.player.x + Math.random() * 40 - 8,
          this.player.y - 10,
          Math.random() > 0.5 ? PALETTE.goldBright : PALETTE.terracotta,
          3
        );
      }
    }

    triggerGameOver(reason) {
      this.state = 'GAMEOVER';
      this.audio.stopMusic();
      this.audio.playGameOver();

      const progress = Math.min(100, Math.round((this.player.x / this.currentLevel.sanctuary.x) * 100));
      document.getElementById('gameover-reason').textContent = reason;
      document.getElementById('go-score').textContent = String(this.score);
      document.getElementById('go-seeds').textContent = `${this.seedsCollected} / ${this.currentLevel.requiredSeeds}`;
      document.getElementById('go-progress').textContent = `${progress}%`;

      this.dom.screenGameOver.classList.remove('hidden');
    }

    updateHUD() {
      const p = this.player;
      const lvl = this.currentLevel;
      if (!p || !lvl) return;

      this.dom.hudLives.innerHTML = '';
      for (let i = 0; i < p.maxLives; i++) {
        const pip = document.createElement('span');
        pip.className = i < p.lives ? 'heart-pip' : 'heart-pip lost';
        this.dom.hudLives.appendChild(pip);
      }

      this.dom.hudSeeds.textContent = `${this.seedsCollected} / ${lvl.requiredSeeds}`;
      this.dom.hudBeans.textContent = String(this.beans);
      this.dom.hudCoins.textContent = String(this.coins);
      this.dom.hudScore.textContent = String(this.score).padStart(5, '0');

      this.dom.hudLevelName.textContent = lvl.shortName;
      this.dom.hudDiffPill.textContent = lvl.difficulty;
      this.dom.hudDiffPill.className = `diff-pill ${lvl.diffClass}`;

      const pct = clamp((p.x / lvl.sanctuary.x) * 100, 0, 100);
      this.dom.hudProgressFill.style.width = `${pct}%`;
      this.dom.hudProgressMarker.style.left = `${pct}%`;
    }

    // ------------------------------------------------------------------------
    // RENDERIZADO VECTORIAL HD DEL ESCENARIO, PARALLAX Y ENTIDADES
    // ------------------------------------------------------------------------
    render() {
      const ctx = this.ctx;
      const lvl = this.currentLevel;
      if (!lvl) return;

      const theme = lvl.theme;
      ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);

      // 1) Cielo en degradado suave
      const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      skyGrad.addColorStop(0, theme.skyTop);
      skyGrad.addColorStop(0.55, theme.skyMid);
      skyGrad.addColorStop(1, theme.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Sol / astro con resplandor y rayos suaves
      const sunX = 520 - this.cameraX * 0.03;
      const sunY = 58;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 72);
      sunGlow.addColorStop(0, 'rgba(255, 241, 166, 0.95)');
      sunGlow.addColorStop(0.38, 'rgba(232, 184, 56, 0.38)');
      sunGlow.addColorStop(1, 'rgba(232, 184, 56, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 18, 0, Math.PI * 2);
      ctx.fill();

      // Nubes ilustradas con curvas suaves (Parallax lento)
      this.drawClouds(ctx, theme.cloud);

      // 2) Montañas lejanas y cercanas con siluetas orgánicas
      this.drawMountains(ctx, theme.mountainFar, 0.15, 225, 78, 220);
      this.drawMountains(ctx, theme.mountainNear, 0.32, 258, 52, 150);

      // 3) Copas de bosque al fondo
      this.drawBackgroundTrees(ctx, theme.treeSilhouette, 0.5);

      ctx.save();
      ctx.translate(-this.cameraX, 0);

      // 4) Decoraciones dibujadas a mano
      for (const dec of this.decorations) {
        if (dec.x + 110 < this.cameraX || dec.x - 110 > this.cameraX + CANVAS_W) continue;
        this.drawDecoration(ctx, dec);
      }

      // 5) Santuario del Cacao
      this.drawSanctuary(ctx, lvl.sanctuary);

      // 6) Plataformas fijas, móviles y quebradizas
      for (const plat of this.platforms) {
        if (plat.x + plat.w < this.cameraX || plat.x > this.cameraX + CANVAS_W) continue;
        this.drawPlatform(ctx, plat, theme);
      }
      for (const mp of this.movingPlatforms) {
        this.drawPlatform(ctx, { ...mp, style: 'wood' }, theme, true);
      }
      for (const cp of this.crumblingPlatforms) {
        if (cp.state === 'fallen') continue;
        this.drawCrumblingPlatform(ctx, cp);
      }

      // 7) Trampas de espinas orgánicas
      for (const haz of this.hazards) {
        this.drawThorns(ctx, haz);
      }

      // 8) Coleccionables vectoriales
      for (const item of this.collectibles) {
        if (item.collected) continue;
        VectorArt.drawCollectible(ctx, item, this.timeElapsed);
      }

      // 9) Enemigos vectoriales
      for (const enemy of this.enemies) {
        if (!enemy.alive) continue;
        if (enemy.type === 'beetle') VectorArt.drawBeetle(ctx, enemy, this.timeElapsed);
        else if (enemy.type === 'slime') VectorArt.drawSlime(ctx, enemy);
        else VectorArt.drawBat(ctx, enemy, this.timeElapsed);
      }

      // 10) Chokito vectorial
      this.drawPlayer(ctx, this.player);

      // 11) Proyectiles de cacao
      for (const b of this.projectiles) {
        VectorArt.drawCacaoBall(ctx, b);
      }

      // 12) Cortina de follaje que oculta caminos secretos
      for (const sec of this.secretZones) {
        if (sec.alpha <= 0) continue;
        this.drawSecretFoliage(ctx, sec);
      }

      // 13) Partículas, destellos y explosiones ilustradas
      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        if (pt.kind === 'ring') {
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (pt.kind === 'star') {
          ctx.fillStyle = pt.color;
          ctx.strokeStyle = PALETTE.ink;
          ctx.lineWidth = 0.8;
          ctx.translate(pt.x, pt.y);
          ctx.beginPath();
          const r = pt.size;
          ctx.moveTo(0, -r);
          ctx.quadraticCurveTo(0, 0, r, 0);
          ctx.quadraticCurveTo(0, 0, 0, r);
          ctx.quadraticCurveTo(0, 0, -r, 0);
          ctx.quadraticCurveTo(0, 0, 0, -r);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    drawClouds(ctx, color) {
      ctx.fillStyle = color;
      const period = 240;
      const shift = (this.cameraX * 0.08 + this.timeElapsed * 8) % period;
      for (let x = -period; x < CANVAS_W + period; x += period) {
        const cx = x - shift;
        const cy = 54 + ((Math.abs(Math.round(x / period)) % 2) * 26);
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 6, 22, 0, Math.PI * 2);
        ctx.arc(cx + 40, cy, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawMountains(ctx, color, factor, baseY, height, stepW) {
      ctx.fillStyle = color;
      const offset = (this.cameraX * factor) % stepW;
      ctx.beginPath();
      ctx.moveTo(-stepW, CANVAS_H);
      for (let x = -stepW; x < CANVAS_W + stepW * 2; x += stepW) {
        const drawX = x - offset;
        ctx.lineTo(drawX, baseY);
        ctx.quadraticCurveTo(drawX + stepW * 0.5, baseY - height, drawX + stepW, baseY);
      }
      ctx.lineTo(CANVAS_W + stepW, CANVAS_H);
      ctx.closePath();
      ctx.fill();
    }

    drawBackgroundTrees(ctx, color, factor) {
      ctx.fillStyle = color;
      const spacing = 108;
      const offset = (this.cameraX * factor) % spacing;
      for (let x = -spacing; x < CANVAS_W + spacing; x += spacing) {
        const tx = x - offset;
        ctx.fillRect(tx + 25, 222, 12, 138);
        ctx.beginPath();
        ctx.arc(tx + 31, 210, 26, 0, Math.PI * 2);
        ctx.arc(tx + 14, 220, 18, 0, Math.PI * 2);
        ctx.arc(tx + 48, 220, 18, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawDecoration(ctx, dec) {
      const x = dec.x;
      const y = dec.y;
      ctx.save();
      ctx.lineJoin = 'round';

      if (dec.type === 'cacaoTree') {
        const s = dec.scale || 1;
        const h = 76 * s;
        // Tronco orgánico curvado
        ctx.fillStyle = PALETTE.cacaoDark;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - 10 * s, y);
        ctx.quadraticCurveTo(x - 6 * s, y - h * 0.5, x - 7 * s, y - h);
        ctx.lineTo(x + 7 * s, y - h);
        ctx.quadraticCurveTo(x + 6 * s, y - h * 0.5, x + 10 * s, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Copa frondosa redondeada
        const drawLeafCluster = (lx, ly, r, col) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(lx, ly, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        };
        drawLeafCluster(x - 18 * s, y - h - 10 * s, 21 * s, PALETTE.oliveDark);
        drawLeafCluster(x + 18 * s, y - h - 10 * s, 21 * s, PALETTE.oliveDark);
        drawLeafCluster(x, y - h - 22 * s, 26 * s, PALETTE.olive);
        drawLeafCluster(x - 6 * s, y - h - 28 * s, 14 * s, PALETTE.oliveLight);

        // Mazorcas detalladas de cacao colgando con nervaduras y brillo
        const drawPod = (px, py, col) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(px, py, 4.8 * s, 7.6 * s, 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = 'rgba(34, 16, 7, 0.4)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, py - 5.5 * s);
          ctx.lineTo(px, py + 5.5 * s);
          ctx.stroke();
          ctx.strokeStyle = PALETTE.ink;
          ctx.lineWidth = 1.6;
        };
        drawPod(x - 14 * s, y - h + 10 * s, PALETTE.gold);
        drawPod(x + 14 * s, y - h + 16 * s, PALETTE.terracotta);
      } else if (dec.type === 'mushroom') {
        // Hongos de bosque ilustrados con sombrero punteado
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.5;
        ctx.fillStyle = PALETTE.cream;
        VectorArt.roundRect(ctx, x - 4, y - 13, 8, 13, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = PALETTE.terracotta;
        ctx.beginPath();
        ctx.moveTo(x - 12, y - 11);
        ctx.bezierCurveTo(x - 12, y - 24, x + 12, y - 24, x + 12, y - 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = PALETTE.cream;
        ctx.beginPath();
        ctx.arc(x - 4.5, y - 16, 2, 0, Math.PI * 2);
        ctx.arc(x + 4, y - 17, 1.6, 0, Math.PI * 2);
        ctx.arc(x + 0.5, y - 13.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (dec.type === 'bush') {
        // Arbusto frondoso ilustrado con florecitas
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.6;
        ctx.fillStyle = PALETTE.oliveDark;
        ctx.beginPath();
        ctx.arc(x - 11, y - 8, 10, 0, Math.PI * 2);
        ctx.arc(x + 11, y - 8, 10, 0, Math.PI * 2);
        ctx.arc(x, y - 13, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = PALETTE.oliveLight;
        ctx.beginPath();
        ctx.arc(x - 4, y - 15, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = PALETTE.goldBright;
        ctx.beginPath();
        ctx.arc(x - 7, y - 10, 2, 0, Math.PI * 2);
        ctx.arc(x + 6, y - 12, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (dec.type === 'broadleaf') {
        // Hojas grandes tropicales dibujadas a mano con nervadura
        const sway = Math.sin(this.timeElapsed * 2 + x * 0.05) * 0.06;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.5;
        const drawLeaf = (ang, len, col) => {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang + sway);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-7, -len * 0.55, 0, -len);
          ctx.quadraticCurveTo(7, -len * 0.55, 0, 0);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, -2);
          ctx.lineTo(0, -len + 4);
          ctx.stroke();
          ctx.restore();
        };
        drawLeaf(-0.45, 25, PALETTE.olive);
        drawLeaf(0.45, 23, PALETTE.olive);
        drawLeaf(0.04, 29, PALETTE.oliveLight);
      } else if (dec.type === 'flower') {
        const sway = Math.sin(this.timeElapsed * 2.5 + x * 0.1) * 2;
        ctx.strokeStyle = PALETTE.oliveLight;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + sway * 0.5, y - 7, x + sway, y - 14);
        ctx.stroke();

        ctx.fillStyle = PALETTE.terracotta;
        for (let a = 0; a < 5; a++) {
          const ang = (a * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(x + sway + Math.cos(ang) * 4, y - 14 + Math.sin(ang) * 4, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = PALETTE.goldBright;
        ctx.beginPath();
        ctx.arc(x + sway, y - 14, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (dec.type === 'rock') {
        ctx.fillStyle = '#6c5548';
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 2, y - 22, x + 26, y - 22, x + 30, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(246, 231, 200, 0.2)';
        ctx.beginPath();
        ctx.ellipse(x + 12, y - 11, 6, 3, -0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (dec.type === 'totem') {
        ctx.fillStyle = PALETTE.terracottaDark;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.7;
        VectorArt.roundRect(ctx, x, y - 48, 24, 48, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = PALETTE.terracotta;
        VectorArt.roundRect(ctx, x + 3, y - 45, 18, 42, 4);
        ctx.fill();

        ctx.fillStyle = PALETTE.gold;
        ctx.beginPath();
        ctx.arc(x + 8, y - 35, 2.4, 0, Math.PI * 2);
        ctx.arc(x + 16, y - 35, 2.4, 0, Math.PI * 2);
        ctx.fill();
        VectorArt.roundRect(ctx, x + 7, y - 26, 10, 4, 2);
        ctx.fill();
      }

      ctx.restore();
    }

    drawPlatform(ctx, plat, theme, isMoving = false) {
      const { x, y, w, h } = plat;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.8;

      if (plat.style === 'wood') {
        const wGrad = ctx.createLinearGradient(x, y, x, y + h);
        wGrad.addColorStop(0, PALETTE.beigeDark);
        wGrad.addColorStop(0.25, theme.wood);
        wGrad.addColorStop(1, theme.woodDark);
        ctx.fillStyle = wGrad;
        VectorArt.roundRect(ctx, x, y, w, h, 5);
        ctx.fill();
        ctx.stroke();

        // Vetas de madera
        ctx.strokeStyle = 'rgba(34, 16, 7, 0.3)';
        ctx.lineWidth = 1.1;
        for (let vx = x + 18; vx < x + w - 8; vx += 24) {
          ctx.beginPath();
          ctx.moveTo(vx, y + 3);
          ctx.lineTo(vx, y + h - 3);
          ctx.stroke();
        }
        if (isMoving) {
          ctx.fillStyle = PALETTE.goldBright;
          ctx.beginPath();
          ctx.arc(x + 7, y + h / 2, 2.3, 0, Math.PI * 2);
          ctx.arc(x + w - 7, y + h / 2, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (plat.style === 'stone') {
        const sGrad = ctx.createLinearGradient(x, y, x, y + h);
        sGrad.addColorStop(0, theme.groundTop);
        sGrad.addColorStop(0.25, '#684c3f');
        sGrad.addColorStop(1, '#36251f');
        ctx.fillStyle = sGrad;
        VectorArt.roundRect(ctx, x, y, w, h, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(246, 231, 200, 0.2)';
        VectorArt.roundRect(ctx, x + 3, y + 2, w - 6, 4, 2);
        ctx.fill();
      } else {
        // Tierra ilustrada con capa superior de césped redondeado
        ctx.fillStyle = theme.groundDirt;
        VectorArt.roundRect(ctx, x, y + 4, w, h - 4, 6);
        ctx.fill();
        ctx.stroke();

        const turfGrad = ctx.createLinearGradient(x, y, x, y + 14);
        turfGrad.addColorStop(0, PALETTE.oliveLight);
        turfGrad.addColorStop(1, theme.groundTop);
        ctx.fillStyle = turfGrad;
        VectorArt.roundRect(ctx, x - 1, y, w + 2, 13, 6);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    drawCrumblingPlatform(ctx, cp) {
      ctx.save();
      ctx.translate(0, cp.offsetY);
      ctx.fillStyle = cp.state === 'shaking' ? PALETTE.terracotta : PALETTE.beigeDark;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.8;
      VectorArt.roundRect(ctx, cp.x, cp.y, cp.w, cp.h, 5);
      ctx.fill();
      ctx.stroke();

      // Grietas dibujadas a mano
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cp.x + cp.w * 0.34, cp.y + 1);
      ctx.lineTo(cp.x + cp.w * 0.39, cp.y + 8);
      ctx.lineTo(cp.x + cp.w * 0.33, cp.y + cp.h - 1);
      ctx.moveTo(cp.x + cp.w * 0.68, cp.y + 2);
      ctx.lineTo(cp.x + cp.w * 0.64, cp.y + 10);
      ctx.stroke();
      ctx.restore();
    }

    drawThorns(ctx, haz) {
      ctx.save();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.4;
      for (let tx = haz.x + 4; tx < haz.x + haz.w - 3; tx += 9) {
        ctx.fillStyle = PALETTE.terracotta;
        ctx.beginPath();
        ctx.moveTo(tx - 4.5, haz.y + haz.h);
        ctx.quadraticCurveTo(tx - 1, haz.y + 2, tx, haz.y);
        ctx.quadraticCurveTo(tx + 2, haz.y + 3, tx + 4.5, haz.y + haz.h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    drawSanctuary(ctx, s) {
      const { x, y, w, h } = s;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2;

      // Arco de piedra esculpido
      const stoneGrad = ctx.createLinearGradient(x, y, x + w, y + h);
      stoneGrad.addColorStop(0, PALETTE.terracotta);
      stoneGrad.addColorStop(1, PALETTE.terracottaDark);
      ctx.fillStyle = stoneGrad;
      VectorArt.roundRect(ctx, x, y + 8, w, h - 8, 12);
      ctx.fill();
      ctx.stroke();

      // Dintel superior dorado
      ctx.fillStyle = PALETTE.beige;
      VectorArt.roundRect(ctx, x - 5, y, w + 10, 15, 6);
      ctx.fill();
      ctx.stroke();

      // Emblema central de cacao
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + 7.5, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Portal interior
      const innerX = x + 14;
      const innerY = y + 22;
      const innerW = w - 28;
      const innerH = h - 22;

      if (this.sanctuaryUnlocked) {
        const portalGrad = ctx.createRadialGradient(
          x + w / 2, innerY + innerH / 2, 4,
          x + w / 2, innerY + innerH / 2, innerH * 0.7
        );
        portalGrad.addColorStop(0, PALETTE.goldBright);
        portalGrad.addColorStop(0.6, PALETTE.gold);
        portalGrad.addColorStop(1, PALETTE.terracotta);
        ctx.fillStyle = portalGrad;
        VectorArt.roundRect(ctx, innerX, innerY, innerW, innerH, 18);
        ctx.fill();
        ctx.stroke();

        // Anillo mágico giratorio
        ctx.strokeStyle = 'rgba(255, 250, 220, 0.8)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x + w / 2, innerY + innerH / 2, 12 + Math.sin(this.timeElapsed * 5) * 2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#1b0d06';
        VectorArt.roundRect(ctx, innerX, innerY, innerW, innerH, 18);
        ctx.fill();
        ctx.stroke();

        // Barras de sellado y candado
        ctx.strokeStyle = PALETTE.terracotta;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(innerX + 10, innerY + 4);
        ctx.lineTo(innerX + 10, innerY + innerH);
        ctx.moveTo(innerX + innerW - 10, innerY + 4);
        ctx.lineTo(innerX + innerW - 10, innerY + innerH);
        ctx.stroke();

        ctx.fillStyle = PALETTE.gold;
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 1.4;
        VectorArt.roundRect(ctx, x + w / 2 - 6, y + 48, 12, 11, 3);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    drawSecretFoliage(ctx, sec) {
      ctx.save();
      ctx.globalAlpha = sec.alpha;
      ctx.fillStyle = PALETTE.oliveDark;
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.5;
      VectorArt.roundRect(ctx, sec.x, sec.y, sec.w, sec.h, 12);
      ctx.fill();
      ctx.stroke();

      for (let lx = sec.x + 14; lx < sec.x + sec.w - 8; lx += 22) {
        for (let ly = sec.y + 14; ly < sec.y + sec.h - 8; ly += 20) {
          ctx.fillStyle = PALETTE.olive;
          ctx.beginPath();
          ctx.arc(lx, ly, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(sec.x + 12, sec.y + 12, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawPlayer(ctx, p) {
      if (!p) return;
      if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) {
        return;
      }

      let state = 'idle';
      if (p.celebrating) {
        state = 'celebrate';
      } else if (p.invulnTimer > INVULN_TIME - 0.35) {
        state = 'hurt';
      } else if (p.throwAnimTimer > 0) {
        state = 'throw';
      } else if (!p.onGround) {
        state = p.vy < 0 ? 'jump' : 'fall';
      } else if (Math.abs(p.vx) > 12) {
        state = p.running ? 'run' : 'walk';
      }

      const blink = state === 'idle' && (Math.floor(p.animTime * 2.5) % 9 === 8);

      VectorArt.drawChokito(ctx, p.x + p.w / 2, p.y + p.h, {
        facing: p.facing,
        state,
        animTime: p.animTime,
        scale: 1,
        blink,
        squashX: p.squashX,
        squashY: p.squashY
      });
    }

    // ------------------------------------------------------------------------
    // RETRATO VECTORIAL ANIMADO DE CHOKITO (PANTALLA DE INICIO)
    // ------------------------------------------------------------------------
    renderPortrait() {
      const ctx = this.portraitCtx;
      ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
      const W = 160;
      const H = 160;
      ctx.clearRect(0, 0, W, H);

      // Fondo ilustrado cálido de selva de cacao
      const bg = ctx.createRadialGradient(80, 72, 10, 80, 80, 105);
      bg.addColorStop(0, '#728844');
      bg.addColorStop(0.65, '#3b4a22');
      bg.addColorStop(1, '#1e2711');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Hojas y mazorcas colgantes
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.6;
      ctx.fillStyle = PALETTE.oliveDark;
      ctx.beginPath();
      ctx.arc(16, 20, 26, 0, Math.PI * 2);
      ctx.arc(146, 24, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.ellipse(24, 38, 6, 10, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.terracotta;
      ctx.beginPath();
      ctx.ellipse(136, 42, 6, 10, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Suelo curvado con césped
      ctx.fillStyle = PALETTE.cacaoMid;
      ctx.fillRect(0, 124, W, 36);
      ctx.fillStyle = PALETTE.olive;
      ctx.beginPath();
      ctx.ellipse(80, 126, 95, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Destellos dorados suaves
      const pulse = 0.5 + 0.5 * Math.sin(this.timeElapsed * 4);
      ctx.fillStyle = `rgba(255, 241, 166, ${0.4 + pulse * 0.5})`;
      ctx.beginPath();
      ctx.arc(30, 86, 2.5, 0, Math.PI * 2);
      ctx.arc(132, 74, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Chokito vectorial grande
      const blink = Math.floor(this.timeElapsed * 2) % 9 === 8;
      VectorArt.drawChokito(ctx, 80, 130, {
        facing: 1,
        state: 'idle',
        animTime: this.timeElapsed,
        scale: 2.15,
        blink
      });
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.chokitoGame = new ChokitoGame();
  });
})();
