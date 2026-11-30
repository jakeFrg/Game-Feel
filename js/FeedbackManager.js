// js/FeedbackManager.js
// Capa 3: cámara y destello | Capa 5: números flotantes | Partículas de impacto (3 capas).
export class FeedbackManager {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;

    // Interruptores de capas (el panel los modifica)
    this.layers = {
      layer3_screenEffects: true,
      layer5_floatingNumbers: true,
      particles: true,
    };

    // Sacudida de cámara
    this.screenShakeTimer = 0;
    this.screenShakeDuration = 0.4;
    this.screenShakeMagnitude = 0;

    // Destello de pantalla
    this.screenFlashTimer = 0;
    this.screenFlashDuration = 0.08; // 80 ms
    this.screenFlashColor = '255, 255, 255';

    // Partículas de impacto
    this.shockwaves = [];     // anillos expansivos
    this.hitStars = [];       // estrella central
    this.particles = [];      // chispas con estela
    this.floatingTexts = [];  // números de daño
  }

  // ===== Capa 3: cámara y destello =====

  // Inicia una sacudida de cámara con la magnitud indicada (px)
  triggerShake(magnitude, duration = 0.4) {
    this.screenShakeMagnitude = magnitude;
    this.screenShakeDuration = duration;
    this.screenShakeTimer = duration;
  }

  // Inicia un destello de color "r, g, b" (80 ms por defecto)
  triggerFlash(color = '255, 255, 255', duration = 0.08) {
    this.screenFlashColor = color;
    this.screenFlashDuration = duration;
    this.screenFlashTimer = duration;
  }

  // Llamar tras ctx.save() y antes de dibujar la escena
  applyCameraShake() {
    if (this.layers.layer3_screenEffects && this.screenShakeTimer > 0) {
      const factor = this.screenShakeTimer / this.screenShakeDuration;
      const mag = this.screenShakeMagnitude * factor * factor; // decaimiento cuadrático
      this.ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
    }
  }

  // Llamar al final, después de ctx.restore(), para cubrir todo el lienzo
  drawScreenFlash() {
    if (this.layers.layer3_screenEffects && this.screenFlashTimer > 0) {
      const alpha = (this.screenFlashTimer / this.screenFlashDuration) * 0.65;
      this.ctx.save();
      this.ctx.fillStyle = `rgba(${this.screenFlashColor}, ${alpha})`;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.restore();
    }
  }

  // ===== Partículas de impacto =====

  // Crea las 3 capas: onda de choque, estrella central y chispas con estela
  spawnImpactSparks(originX, originY, baseColor, isEmpowered = false) {
    if (!this.layers.particles) return;

    // 1. Onda de choque expansiva
    this.shockwaves.push({
      x: originX, y: originY,
      radius: 8, maxRadius: isEmpowered ? 95 : 65,
      thickness: isEmpowered ? 8 : 5,
      color: baseColor, life: 0, maxLife: 0.28,
    });

    // 2. Destello estelar central
    this.hitStars.push({
      x: originX, y: originY,
      size: isEmpowered ? 55 : 38,
      rotation: Math.random() * Math.PI,
      rotationSpeed: (Math.random() - 0.5) * 8,
      color: '#ffffff', glowColor: baseColor,
      life: 0, maxLife: 0.22,
    });

    // 3. Chispas direccionales con estela
    const count = isEmpowered ? 28 : 18;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
      const speed = isEmpowered ? (220 + Math.random() * 260) : (160 + Math.random() * 200);

      this.particles.push({
        x: originX, y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 50,
        gravity: 420, drag: 0.93,
        thickness: 3 + Math.random() * 3.5,
        color: Math.random() > 0.4 ? baseColor : '#ffffff',
        life: 0, maxLife: 0.45 + Math.random() * 0.3,
      });
    }
  }

  // ===== Capa 5: números flotantes =====

  spawnFloatingText(text, x, y, color = '#ffffff', fontSize = 30) {
    if (!this.layers.layer5_floatingNumbers) return;
    this.floatingTexts.push({ text, x, startY: y, color, fontSize, life: 0, maxLife: 0.9 });
  }

  // ===== Actualización =====

  update(dt) {
    if (this.screenShakeTimer > 0) this.screenShakeTimer -= dt;
    if (this.screenFlashTimer > 0) this.screenFlashTimer -= dt;

    // Ondas: el radio crece con ease-out
    for (const s of this.shockwaves) {
      s.life += dt;
      const t = Math.min(1, s.life / s.maxLife);
      s.radius = 8 + (s.maxRadius - 8) * (1 - (1 - t) * (1 - t));
    }

    // Estrellas: giran mientras viven
    for (const st of this.hitStars) {
      st.life += dt;
      st.rotation += st.rotationSpeed * dt;
    }

    // Chispas: gravedad parabólica y fricción (independiente de los fps)
    for (const p of this.particles) {
      p.life += dt;
      p.vy += p.gravity * dt;
      const friccion = Math.pow(p.drag, dt * 60);
      p.vx *= friccion;
      p.vy *= friccion;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (const ft of this.floatingTexts) ft.life += dt;

    // Elimina lo que ya terminó su ciclo de vida
    this.shockwaves = this.shockwaves.filter(s => s.life < s.maxLife);
    this.hitStars = this.hitStars.filter(s => s.life < s.maxLife);
    this.particles = this.particles.filter(p => p.life < p.maxLife);
    this.floatingTexts = this.floatingTexts.filter(f => f.life < f.maxLife);
  }

  // Borra todos los efectos activos (reinicio del combate)
  clear() {
    this.shockwaves = [];
    this.hitStars = [];
    this.particles = [];
    this.floatingTexts = [];
    this.screenShakeTimer = 0;
    this.screenFlashTimer = 0;
  }

  // ===== Dibujo =====

  // Dibuja todas las capas de efectos (dentro de la sacudida de cámara)
  drawEffects(ctx) {
    this.drawShockwaves(ctx);
    this.drawHitStars(ctx);
    this.drawParticles(ctx);
    this.drawFloatingNumbers(ctx);
  }

  drawShockwaves(ctx) {
    if (!this.layers.particles) return;
    for (const s of this.shockwaves) {
      const progress = s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(1, s.thickness * (1 - progress));
      ctx.stroke();
      ctx.restore();
    }
  }

  // Estrella de 4 puntas con resplandor
  drawHitStars(ctx) {
    if (!this.layers.particles) return;
    for (const st of this.hitStars) {
      const progress = st.life / st.maxLife;
      const size = st.size * (1 - progress * 0.5);

      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.rotation);
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.shadowColor = st.glowColor;
      ctx.shadowBlur = 18;
      ctx.fillStyle = st.color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? size : size * 0.28; // punta / valle
        const a = (Math.PI / 4) * i;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Chispas con estela en modo de fusión aditiva
  drawParticles(ctx) {
    if (!this.layers.particles) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter'; // modo aditivo

    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      const alpha = Math.max(0, 1.0 - progress);
      const tailX = p.x - (p.vx * 0.038);
      const tailY = p.y - (p.vy * 0.038);

      // Estela hacia el vector de velocidad anterior
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tailX, tailY);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, p.thickness * (1.0 - progress * 0.6));
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha;
      ctx.stroke();

      // Cabeza blanca incandescente
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.thickness * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = alpha;
      ctx.fill();
    }
    ctx.restore();
  }

  // Números de daño: suben con ease-out y se desvanecen en el último 40 %
  drawFloatingNumbers(ctx) {
    if (!this.layers.layer5_floatingNumbers) return;
    for (const ft of this.floatingTexts) {
      const progress = ft.life / ft.maxLife;
      const y = ft.startY - Math.sin(progress * Math.PI * 0.5) * 45;
      const alpha = progress > 0.6 ? 1.0 - (progress - 0.6) / 0.4 : 1.0;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `900 ${ft.fontSize}px 'Segoe UI', Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, y);
      ctx.restore();
    }
  }
}
