'use client';

import type { PetSpecies } from '@/types/pet';

/**
 * Draws the couple's current pet species onto a 2D HTML5 Canvas
 * with 2.5D shading, ears/tufts, eyes, cheeks, and species details.
 */
export function drawPetSprite2D(
  ctx: CanvasRenderingContext2D,
  species: PetSpecies,
  x: number,
  y: number,
  radius: number,
  opts?: {
    tilt?: number;
    flapPhase?: number;
    blink?: boolean;
  }
) {
  const tilt = opts?.tilt ?? 0;
  const flap = Math.sin(opts?.flapPhase ?? 0);
  const blink = opts?.blink ?? false;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Soft 2.5D rim shadow underneath
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.22, radius * 0.92, radius * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();

  if (species === 'mochi') {
    // Bunny: long rounded ears + fluffy cream body
    ctx.save();
    ctx.rotate(-0.22 + flap * 0.18);
    ctx.fillStyle = '#FFF9F0';
    ctx.strokeStyle = '#DFD2C0';
    ctx.lineWidth = Math.max(1.5, radius * 0.09);
    ctx.beginPath();
    ctx.ellipse(-radius * 0.34, -radius * 1.02, radius * 0.24, radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7A198';
    ctx.beginPath();
    ctx.ellipse(-radius * 0.34, -radius * 1.0, radius * 0.12, radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(0.22 - flap * 0.18);
    ctx.fillStyle = '#FFF9F0';
    ctx.strokeStyle = '#DFD2C0';
    ctx.lineWidth = Math.max(1.5, radius * 0.09);
    ctx.beginPath();
    ctx.ellipse(radius * 0.34, -radius * 1.02, radius * 0.24, radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7A198';
    ctx.beginPath();
    ctx.ellipse(radius * 0.34, -radius * 1.0, radius * 0.12, radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Fluffy tail on back-left
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#DFD2C0';
    ctx.lineWidth = Math.max(1.5, radius * 0.08);
    ctx.beginPath();
    ctx.arc(-radius * 0.88, radius * 0.25, radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head/body
    const grad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.35, radius * 0.15, 0, 0, radius);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(1, '#F6ECE0');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#D9CBB8';
    ctx.lineWidth = Math.max(2, radius * 0.1);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.02, radius * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes & cheeks
    drawEyes(ctx, radius, blink);
    ctx.fillStyle = '#F79D94';
    ctx.beginPath();
    ctx.ellipse(-radius * 0.48, radius * 0.18, radius * 0.18, radius * 0.11, 0, 0, Math.PI * 2);
    ctx.ellipse(radius * 0.48, radius * 0.18, radius * 0.18, radius * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Nose
    ctx.fillStyle = '#F26B5B';
    ctx.beginPath();
    ctx.ellipse(radius * 0.06, radius * 0.08, radius * 0.11, radius * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'kumo') {
    // Fox: bushy tail + pointy ears with dark tips + rounded orange head + snout
    // Tail
    ctx.save();
    ctx.rotate(-0.15 + flap * 0.16);
    ctx.fillStyle = '#EE7836';
    ctx.strokeStyle = '#C4581F';
    ctx.lineWidth = Math.max(1.5, radius * 0.09);
    ctx.beginPath();
    ctx.ellipse(-radius * 0.95, radius * 0.15, radius * 0.48, radius * 0.25, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF5E4';
    ctx.beginPath();
    ctx.arc(-radius * 1.28, radius * 0.26, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Ears
    const drawFoxEar = (dir: number) => {
      ctx.save();
      ctx.translate(dir * radius * 0.52, -radius * 0.52);
      ctx.rotate(dir * 0.28);
      ctx.fillStyle = '#EE7836';
      ctx.strokeStyle = '#C4581F';
      ctx.lineWidth = Math.max(1.5, radius * 0.08);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.26, radius * 0.2);
      ctx.lineTo(0, -radius * 0.58);
      ctx.lineTo(radius * 0.26, radius * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2C221D';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.11, -radius * 0.24);
      ctx.lineTo(0, -radius * 0.58);
      ctx.lineTo(radius * 0.11, -radius * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFF5E4';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.12, radius * 0.1);
      ctx.lineTo(0, -radius * 0.22);
      ctx.lineTo(radius * 0.12, radius * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawFoxEar(-1);
    drawFoxEar(1);

    // Body/head
    const grad = ctx.createRadialGradient(-radius * 0.2, -radius * 0.3, radius * 0.15, 0, 0, radius);
    grad.addColorStop(0, '#FF9D5E');
    grad.addColorStop(1, '#E66E2D');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#C4581F';
    ctx.lineWidth = Math.max(2, radius * 0.1);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.02, radius * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream cheek fur
    ctx.fillStyle = '#FFF5E4';
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.34, radius * 0.82, radius * 0.42, 0, 0, Math.PI);
    ctx.fill();

    // Snout
    ctx.fillStyle = '#FFF5E4';
    ctx.beginPath();
    ctx.ellipse(radius * 0.22, radius * 0.14, radius * 0.3, radius * 0.19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E1815';
    ctx.beginPath();
    ctx.arc(radius * 0.42, radius * 0.08, radius * 0.1, 0, Math.PI * 2);
    ctx.fill();

    drawEyes(ctx, radius, blink);
  } else if (species === 'pipo') {
    // Owl: ovoid blue feathers + flapping wing + facial discs + golden beak + tufts
    // Tufts
    const drawTuft = (dir: number) => {
      ctx.fillStyle = '#3B567C';
      ctx.beginPath();
      ctx.moveTo(dir * radius * 0.28, -radius * 0.64);
      ctx.lineTo(dir * radius * 0.68, -radius * 1.06);
      ctx.lineTo(dir * radius * 0.64, -radius * 0.42);
      ctx.closePath();
      ctx.fill();
    };
    drawTuft(-1);
    drawTuft(1);

    const grad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.3, radius * 0.15, 0, 0, radius);
    grad.addColorStop(0, '#789AC4');
    grad.addColorStop(1, '#4C6B94');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#365073';
    ctx.lineWidth = Math.max(2, radius * 0.1);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.96, radius * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly
    ctx.fillStyle = '#FBF3E2';
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.34, radius * 0.56, radius * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Facial discs
    ctx.fillStyle = '#FBF3E2';
    ctx.beginPath();
    ctx.arc(-radius * 0.28, -radius * 0.1, radius * 0.3, 0, Math.PI * 2);
    ctx.arc(radius * 0.28, -radius * 0.1, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();

    drawEyes(ctx, radius, blink, -0.1);

    // Golden beak
    ctx.fillStyle = '#F5A01D';
    ctx.strokeStyle = '#C97B0C';
    ctx.lineWidth = Math.max(1.2, radius * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.04);
    ctx.lineTo(radius * 0.22, radius * 0.12);
    ctx.lineTo(0, radius * 0.26);
    ctx.lineTo(-radius * 0.14, radius * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Animated flapping wing on side
    ctx.save();
    ctx.translate(-radius * 0.2, radius * 0.15);
    ctx.rotate(-0.2 + flap * 0.55);
    ctx.fillStyle = '#3B567C';
    ctx.beginPath();
    ctx.ellipse(-radius * 0.15, radius * 0.06, radius * 0.44, radius * 0.24, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Cat (Michi): Siamese cream & cocoa + pointy ears + curved tail + whiskers
    ctx.save();
    ctx.strokeStyle = '#6B5346';
    ctx.lineWidth = Math.max(4, radius * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-radius * 0.78, radius * 0.28);
    ctx.quadraticCurveTo(-radius * 1.38, -radius * 0.05 + flap * radius * 0.2, -radius * 1.1, -radius * 0.65);
    ctx.stroke();
    ctx.restore();

    // Pointy cat ears
    const drawCatEar = (dir: number) => {
      ctx.save();
      ctx.translate(dir * radius * 0.52, -radius * 0.5);
      ctx.rotate(dir * 0.25);
      ctx.fillStyle = '#6B5346';
      ctx.strokeStyle = '#4B392F';
      ctx.lineWidth = Math.max(1.5, radius * 0.08);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.25, radius * 0.2);
      ctx.lineTo(0, -radius * 0.48);
      ctx.lineTo(radius * 0.25, radius * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F27D88';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.12, radius * 0.1);
      ctx.lineTo(0, -radius * 0.24);
      ctx.lineTo(radius * 0.12, radius * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawCatEar(-1);
    drawCatEar(1);

    const grad = ctx.createRadialGradient(-radius * 0.2, -radius * 0.3, radius * 0.15, 0, 0, radius);
    grad.addColorStop(0, '#FFF8EE');
    grad.addColorStop(1, '#EADACB');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#C9B3A0';
    ctx.lineWidth = Math.max(2, radius * 0.1);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.0, radius * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft cocoa mask
    ctx.fillStyle = '#6B5346';
    ctx.beginPath();
    ctx.ellipse(radius * 0.06, radius * 0.06, radius * 0.62, radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Muzzle puffs
    ctx.fillStyle = '#F8EDE0';
    ctx.beginPath();
    ctx.arc(-radius * 0.08, radius * 0.18, radius * 0.14, 0, Math.PI * 2);
    ctx.arc(radius * 0.2, radius * 0.18, radius * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Pink triangular nose
    ctx.fillStyle = '#F27D88';
    ctx.beginPath();
    ctx.moveTo(radius * 0.06, radius * 0.14);
    ctx.lineTo(-radius * 0.03, radius * 0.04);
    ctx.lineTo(radius * 0.15, radius * 0.04);
    ctx.closePath();
    ctx.fill();

    drawEyes(ctx, radius, blink);

    // Whiskers
    ctx.strokeStyle = '#3B2F28';
    ctx.lineWidth = Math.max(1.2, radius * 0.055);
    ctx.beginPath();
    ctx.moveTo(-radius * 0.45, radius * 0.12);
    ctx.lineTo(-radius * 0.85, radius * 0.05);
    ctx.moveTo(-radius * 0.45, radius * 0.22);
    ctx.lineTo(-radius * 0.85, radius * 0.28);
    ctx.moveTo(radius * 0.48, radius * 0.12);
    ctx.lineTo(radius * 0.88, radius * 0.05);
    ctx.moveTo(radius * 0.48, radius * 0.22);
    ctx.lineTo(radius * 0.88, radius * 0.28);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEyes(
  ctx: CanvasRenderingContext2D,
  radius: number,
  blink: boolean,
  offsetY = -0.1
) {
  const ey = radius * offsetY;
  const ex = radius * 0.28;
  ctx.fillStyle = '#221B17';
  if (blink) {
    ctx.strokeStyle = '#221B17';
    ctx.lineWidth = Math.max(2, radius * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-ex - radius * 0.12, ey);
    ctx.lineTo(-ex + radius * 0.12, ey);
    ctx.moveTo(ex - radius * 0.12, ey);
    ctx.lineTo(ex + radius * 0.12, ey);
    ctx.stroke();
    return;
  }

  ctx.beginPath();
  ctx.arc(-ex, ey, radius * 0.115, 0, Math.PI * 2);
  ctx.arc(ex, ey, radius * 0.115, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-ex + radius * 0.035, ey - radius * 0.035, radius * 0.04, 0, Math.PI * 2);
  ctx.arc(ex + radius * 0.035, ey - radius * 0.035, radius * 0.04, 0, Math.PI * 2);
  ctx.fill();
}

interface PetAvatar2DProps {
  species: PetSpecies;
  size?: number;
  className?: string;
}

export function PetAvatar2D({ species, size = 64, className = '' }: PetAvatar2DProps) {
  if (species === 'mochi') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className={className}
        aria-label="Mochi el conejito"
      >
        <ellipse cx="34" cy="24" rx="10" ry="22" transform="rotate(-12 34 24)" fill="#FFF9F0" stroke="#DFD2C0" strokeWidth="3.5" />
        <ellipse cx="34" cy="25" rx="5" ry="13" transform="rotate(-12 34 25)" fill="#F7A198" />
        <ellipse cx="66" cy="24" rx="10" ry="22" transform="rotate(12 66 24)" fill="#FFF9F0" stroke="#DFD2C0" strokeWidth="3.5" />
        <ellipse cx="66" cy="25" rx="5" ry="13" transform="rotate(12 66 25)" fill="#F7A198" />
        <ellipse cx="50" cy="61" rx="33" ry="29" fill="#FFFBF4" stroke="#D9CBB8" strokeWidth="3.5" />
        <circle cx="38" cy="56" r="4.5" fill="#221B17" />
        <circle cx="62" cy="56" r="4.5" fill="#221B17" />
        <circle cx="39.5" cy="54.5" r="1.5" fill="#FFFFFF" />
        <circle cx="63.5" cy="54.5" r="1.5" fill="#FFFFFF" />
        <ellipse cx="29" cy="66" rx="6.5" ry="4" fill="#F79D94" />
        <ellipse cx="71" cy="66" rx="6.5" ry="4" fill="#F79D94" />
        <ellipse cx="50" cy="63" rx="4.5" ry="3" fill="#F26B5B" />
      </svg>
    );
  }

  if (species === 'kumo') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className={className}
        aria-label="Kumo el zorrito"
      >
        <path d="M22 48 L24 14 L46 38 Z" fill="#EE7836" stroke="#C4581F" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M24 14 L23 28 L33 25 Z" fill="#2C221D" />
        <path d="M78 48 L76 14 L54 38 Z" fill="#EE7836" stroke="#C4581F" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M76 14 L77 28 L67 25 Z" fill="#2C221D" />
        <ellipse cx="50" cy="59" rx="34" ry="29" fill="#F58642" stroke="#C4581F" strokeWidth="3.5" />
        <path d="M18 61 Q50 92 82 61 Q68 62 50 74 Q32 62 18 61 Z" fill="#FFF5E4" />
        <ellipse cx="50" cy="68" rx="13" ry="8" fill="#FFF5E4" />
        <circle cx="38" cy="54" r="4.5" fill="#221B17" />
        <circle cx="62" cy="54" r="4.5" fill="#221B17" />
        <circle cx="39.5" cy="52.5" r="1.5" fill="#FFFFFF" />
        <circle cx="63.5" cy="52.5" r="1.5" fill="#FFFFFF" />
        <circle cx="50" cy="65" r="4.5" fill="#1E1815" />
      </svg>
    );
  }

  if (species === 'pipo') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        className={className}
        aria-label="Pipo el búho"
      >
        <path d="M24 38 L18 16 L40 28 Z" fill="#3B567C" stroke="#2D4363" strokeWidth="3" strokeLinejoin="round" />
        <path d="M76 38 L82 16 L60 28 Z" fill="#3B567C" stroke="#2D4363" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="50" cy="56" rx="33" ry="33" fill="#5C7DA8" stroke="#365073" strokeWidth="3.5" />
        <ellipse cx="50" cy="68" rx="20" ry="18" fill="#FBF3E2" />
        <circle cx="38" cy="48" r="12" fill="#FBF3E2" />
        <circle cx="62" cy="48" r="12" fill="#FBF3E2" />
        <circle cx="38" cy="48" r="5" fill="#221B17" />
        <circle cx="62" cy="48" r="5" fill="#221B17" />
        <circle cx="39.5" cy="46.5" r="1.7" fill="#FFFFFF" />
        <circle cx="63.5" cy="46.5" r="1.7" fill="#FFFFFF" />
        <path d="M44 54 L50 66 L56 54 Z" fill="#F5A01D" stroke="#C97B0C" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      aria-label="Michi el gatito"
    >
      <path d="M22 48 L24 16 L46 38 Z" fill="#6B5346" stroke="#4B392F" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M27 40 L27 25 L39 36 Z" fill="#F27D88" />
      <path d="M78 48 L76 16 L54 38 Z" fill="#6B5346" stroke="#4B392F" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M73 40 L73 25 L61 36 Z" fill="#F27D88" />
      <ellipse cx="50" cy="59" rx="33" ry="29" fill="#F4E8D8" stroke="#C9B3A0" strokeWidth="3.5" />
      <ellipse cx="50" cy="60" rx="22" ry="16" fill="#6B5346" />
      <circle cx="45" cy="65" r="5.5" fill="#F8EDE0" />
      <circle cx="55" cy="65" r="5.5" fill="#F8EDE0" />
      <path d="M46 58 L54 58 L50 64 Z" fill="#F27D88" />
      <circle cx="38" cy="54" r="4.5" fill="#221B17" />
      <circle cx="62" cy="54" r="4.5" fill="#221B17" />
      <circle cx="39.5" cy="52.5" r="1.5" fill="#FFFFFF" />
      <circle cx="63.5" cy="52.5" r="1.5" fill="#FFFFFF" />
      <path d="M12 58 L28 60 M12 66 L28 64 M88 58 L72 60 M88 66 L72 64" stroke="#3B2F28" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
