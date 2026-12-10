import type {
  InsertChatMessage,
  InsertDetailKind,
  LanguageCode,
  SceneInsertDetail,
  SceneItem,
} from '../types';

function cleanSnippet(text: string, maxLen = 78): string {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  if (!trimmed) return '';
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen - 1).trim()}…`;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function inferInsertKindFromScene(scene: SceneItem): InsertDetailKind {
  if (scene.sceneTransition === 'blank') return 'none';
  if (scene.insertDetail) return scene.insertDetail.kind;

  const prop = (scene.propLabel || '').toLowerCase();
  const txt = `${scene.title} ${scene.narration} ${scene.subtitle} ${
    (scene.dialogueLines ?? []).map((d) => d.text).join(' ')
  }`.toLowerCase();

  if (
    scene.action === 'use_phone' ||
    prop === 'phone' ||
    /\b(chat|pesan|whatsapp|wa|hp|ponsel|handphone|telepon|sms|notifikasi|balas pesan|texting|message)\b/i.test(
      txt,
    )
  ) {
    return 'phone_chat';
  }
  if (
    scene.action === 'read_letter' ||
    prop === 'letter' ||
    /\b(surat|catatan|resep|undangan|amplop|memo|letter|note|recipe|scroll)\b/i.test(txt)
  ) {
    return 'letter';
  }
  if (
    scene.action === 'read_map' ||
    prop === 'map' ||
    /\b(peta|denah|kompas|rute rahasia|map|trail|compass)\b/i.test(txt)
  ) {
    return 'map';
  }
  if (
    prop === 'book' ||
    /\b(baca buku|membaca buku|halaman|buku catatan|jurnal|logbook|diary|reading book)\b/i.test(
      txt,
    )
  ) {
    return 'book';
  }
  return 'none';
}

export function resolveSceneInsertDetail(
  scene: SceneItem | undefined,
  heroName: string,
  language: LanguageCode = 'id',
): SceneInsertDetail | null {
  if (!scene || scene.sceneTransition === 'blank') return null;

  if (scene.insertDetail) {
    if (scene.insertDetail.kind === 'none') return null;
    return scene.insertDetail;
  }

  const kind = inferInsertKindFromScene(scene);
  if (kind === 'none') return null;

  const npcLabel = scene.npcCast?.label?.trim() || (language === 'id' ? 'Sahabat' : 'Friend');
  const sentences = splitSentences(scene.narration || scene.subtitle || scene.title);
  const dialogue = (scene.dialogueLines ?? []).filter((d) => d.text.trim().length > 0);

  if (kind === 'phone_chat') {
    const incomingText =
      sentences.find(
        (s) =>
          !/\b(ponsel|handphone|hp|berbunyi|membuka|melihat|mengecek|checks?|opening|phone)\b/i.test(
            s,
          ),
      ) ||
      scene.subtitle ||
      sentences[0] ||
      (language === 'id'
        ? `Halo ${heroName}, ada kabar penting nih! Cek petunjuknya sekarang ya.`
        : `Hey ${heroName}, urgent update! Check the clue right away.`);

    const messages: InsertChatMessage[] =
      dialogue.length > 0
        ? dialogue.slice(0, 3).map((d, idx) => ({
            from: d.speakerRole === 'hero' ? 'hero' : 'other',
            senderName: d.speakerName || (d.speakerRole === 'hero' ? heroName : npcLabel),
            text: cleanSnippet(d.text, 88),
            time: `08:${String(12 + idx * 2).padStart(2, '0')}`,
          }))
        : [
            {
              from: 'other',
              senderName: npcLabel,
              text: cleanSnippet(incomingText, 88),
              time: '08:14',
            },
            {
              from: 'hero',
              senderName: heroName,
              text:
                language === 'id'
                  ? 'Siap! Pesannya sudah kubaca, aku langsung menuju ke sana.'
                  : 'Got it! Just read your chat, heading there right now.',
              time: '08:15',
            },
          ];

    return {
      kind: 'phone_chat',
      appOrHeader: 'KartoChat',
      senderOrTitle: npcLabel,
      messages,
      highlightClue: cleanSnippet(scene.subtitle || scene.title, 54),
    };
  }

  if (kind === 'letter') {
    const bodyLines =
      dialogue.length > 0
        ? dialogue.slice(0, 3).map((d) => cleanSnippet(d.text, 74))
        : sentences.length > 0
          ? sentences.slice(0, 3).map((s) => cleanSnippet(s, 74))
          : [
              language === 'id'
                ? `Untuk ${heroName}, simpan petunjuk penting ini baik-baik.`
                : `Dear ${heroName}, keep this important clue safe.`,
            ];
    return {
      kind: 'letter',
      appOrHeader: language === 'id' ? 'Isi Surat' : 'Letter Close-Up',
      senderOrTitle:
        scene.npcCast?.label?.trim()
          ? language === 'id'
            ? `Dari: ${scene.npcCast.label.trim()}`
            : `From: ${scene.npcCast.label.trim()}`
          : scene.title,
      messages: [],
      bodyLines,
      highlightClue: cleanSnippet(scene.subtitle || scene.title, 56),
    };
  }

  if (kind === 'map') {
    const bodyLines =
      sentences.length > 0
        ? sentences.slice(0, 2).map((s) => cleanSnippet(s, 70))
        : [
            language === 'id'
              ? 'Ikuti jalur batu menuju titik tanda merah.'
              : 'Follow the cobblestone trail toward the marked X.',
          ];
    return {
      kind: 'map',
      appOrHeader: language === 'id' ? 'Sorotan Peta' : 'Trail Map Detail',
      senderOrTitle: scene.customBackdrop?.locationName || scene.title,
      messages: [],
      bodyLines,
      highlightClue: cleanSnippet(scene.subtitle || scene.title, 54),
    };
  }

  return {
    kind: 'book',
    appOrHeader: language === 'id' ? 'Halaman Catatan' : 'Journal Page',
    senderOrTitle: scene.title,
    messages: [],
    bodyLines:
      sentences.length > 0
        ? sentences.slice(0, 3).map((s) => cleanSnippet(s, 74))
        : [cleanSnippet(scene.subtitle || scene.narration, 74)],
    highlightClue: cleanSnippet(scene.subtitle || scene.title, 54),
  };
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

export function drawInsertSpotlightCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  detail: SceneInsertDetail,
  sceneProgress: number,
  heroName: string,
  isPortrait: boolean,
): void {
  if (!detail || detail.kind === 'none') return;

  const enterT = Math.min(1, Math.max(0, sceneProgress / 0.14));
  const eased = 1 - Math.pow(1 - enterT, 3);
  if (eased <= 0.02) return;

  const cardW = isPortrait ? Math.round(width * 0.76) : Math.round(width * 0.365);
  const cardH = isPortrait ? Math.round(height * 0.31) : Math.round(height * 0.57);
  const cardX = isPortrait ? Math.round((width - cardW) / 2) : Math.round(width * 0.595);
  const cardY = isPortrait ? Math.round(height * 0.075) : Math.round(height * 0.14);

  const scale = 0.92 + 0.08 * eased;
  const cx = cardX + cardW / 2;
  const cy = cardY + cardH / 2;

  ctx.save();
  ctx.globalAlpha = eased;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  // Soft elevation shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;

  const s = Math.max(0.75, cardW / 380);
  const pad = Math.round(16 * s);

  if (detail.kind === 'phone_chat') {
    // Sleek Phone Bezel
    ctx.fillStyle = '#0B111E';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, Math.round(24 * s));
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner chat screen
    const scrX = cardX + 7;
    const scrY = cardY + 7;
    const scrW = cardW - 14;
    const scrH = cardH - 14;
    ctx.fillStyle = '#111927';
    ctx.beginPath();
    ctx.roundRect(scrX, scrY, scrW, scrH, Math.round(18 * s));
    ctx.fill();

    // Chat App Header Bar
    const hdrH = Math.round(54 * s);
    ctx.fillStyle = '#182235';
    ctx.beginPath();
    ctx.roundRect(scrX, scrY, scrW, hdrH, [Math.round(18 * s), Math.round(18 * s), 0, 0]);
    ctx.fill();

    // Avatar badge
    const avR = Math.round(15 * s);
    const avX = scrX + pad + avR;
    const avY = scrY + hdrH / 2 + 2;
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(avX, avY, avR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = `800 ${Math.round(14 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((detail.senderOrTitle || 'C').charAt(0).toUpperCase(), avX, avY);

    // Online green dot
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(avX + avR * 0.72, avY + avR * 0.72, Math.round(4.5 * s), 0, Math.PI * 2);
    ctx.fill();

    // Sender & App label
    ctx.textAlign = 'left';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 ${Math.round(14 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(detail.senderOrTitle || 'Chat', avX + avR + 10 * s, avY - 7 * s, scrW - 110 * s);
    ctx.fillStyle = '#38BDF8';
    ctx.font = `600 ${Math.round(10.5 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(
      `${detail.appOrHeader || 'KartoChat'} · Online`,
      avX + avR + 10 * s,
      avY + 9 * s,
      scrW - 110 * s,
    );

    // Messages
    let msgY = scrY + hdrH + 14 * s;
    const bubbleFontSize = Math.round(12.5 * s);
    const lineH = Math.round(16 * s);
    const maxBubbleW = scrW * 0.78;
    const messages = detail.messages.slice(0, 3);

    messages.forEach((msg, idx) => {
      const msgReveal = Math.min(
        1,
        Math.max(0, (sceneProgress - (0.1 + idx * 0.22)) / 0.14),
      );
      if (msgReveal <= 0.02) return;

      ctx.save();
      ctx.globalAlpha = eased * msgReveal;
      ctx.font = `500 ${bubbleFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const wrapped = wrapLines(ctx, msg.text, maxBubbleW - 22 * s, 3);
      const textW = Math.max(
        64 * s,
        ...wrapped.map((l) => ctx.measureText(l).width),
      );
      const bubW = Math.min(maxBubbleW, textW + 24 * s);
      const bubH = wrapped.length * lineH + 22 * s;
      const isHero = msg.from === 'hero';
      const bubX = isHero ? scrX + scrW - pad - bubW : scrX + pad;

      if (msgY + bubH > scrY + scrH - 36 * s) {
        ctx.restore();
        return;
      }

      ctx.fillStyle = isHero ? '#0284C7' : '#243047';
      ctx.beginPath();
      ctx.roundRect(bubX, msgY, bubW, bubH, Math.round(12 * s));
      ctx.fill();

      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      wrapped.forEach((l, li) => {
        ctx.fillText(l, bubX + 12 * s, msgY + 8 * s + li * lineH);
      });

      // Timestamp + blue double tick
      ctx.fillStyle = isHero ? 'rgba(224, 242, 254, 0.85)' : 'rgba(148, 163, 184, 0.85)';
      ctx.font = `600 ${Math.round(9.5 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = 'right';
      const metaLabel = `${msg.time || '08:14'}${isHero ? ' ✓✓' : ''}`;
      ctx.fillText(metaLabel, bubX + bubW - 10 * s, msgY + bubH - 13 * s);

      ctx.restore();
      msgY += bubH + 10 * s;
    });

    // Bottom Clue / Typing Strip
    if (detail.highlightClue) {
      const pillH = Math.round(28 * s);
      const pillY = scrY + scrH - pillH - 10 * s;
      ctx.fillStyle = '#1B273D';
      ctx.beginPath();
      ctx.roundRect(scrX + pad, pillY, scrW - pad * 2, pillH, Math.round(10 * s));
      ctx.fill();
      ctx.fillStyle = '#FCD34D';
      ctx.font = `600 ${Math.round(10.5 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(detail.highlightClue, scrX + pad + 10 * s, pillY + pillH / 2, scrW - pad * 2 - 20 * s);
    }
  } else if (detail.kind === 'map') {
    // Warm Illustrated Parchment Trail Map
    ctx.fillStyle = '#F4E6C3';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, Math.round(18 * s));
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Header
    ctx.fillStyle = '#78350F';
    ctx.font = `800 ${Math.round(13.5 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(detail.senderOrTitle || detail.appOrHeader, cardX + pad, cardY + pad, cardW - pad * 3);

    // Compass circle top-right
    const compX = cardX + cardW - pad - 18 * s;
    const compY = cardY + pad + 12 * s;
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(compX, compY, 13 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(compX, compY - 9 * s);
    ctx.lineTo(compX + 4 * s, compY + 2 * s);
    ctx.lineTo(compX - 4 * s, compY + 2 * s);
    ctx.closePath();
    ctx.fill();

    // Dashed trail + X destination
    const mapTop = cardY + pad + 34 * s;
    const mapH = cardH - pad * 2 - 86 * s;
    ctx.fillStyle = '#E8D5A7';
    ctx.beginPath();
    ctx.roundRect(cardX + pad, mapTop, cardW - pad * 2, mapH, Math.round(12 * s));
    ctx.fill();

    ctx.strokeStyle = '#B91C1C';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(cardX + pad + 24 * s, mapTop + mapH - 22 * s);
    ctx.bezierCurveTo(
      cardX + cardW * 0.38,
      mapTop + 20 * s,
      cardX + cardW * 0.62,
      mapTop + mapH - 18 * s,
      cardX + cardW - pad - 34 * s,
      mapTop + 28 * s,
    );
    ctx.stroke();
    ctx.setLineDash([]);

    // Red X target
    const xPos = cardX + cardW - pad - 34 * s;
    const yPos = mapTop + 28 * s;
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(xPos - 9 * s, yPos - 9 * s);
    ctx.lineTo(xPos + 9 * s, yPos + 9 * s);
    ctx.moveTo(xPos + 9 * s, yPos - 9 * s);
    ctx.lineTo(xPos - 9 * s, yPos + 9 * s);
    ctx.stroke();

    // Caption & Clue
    const lines = detail.bodyLines ?? [];
    ctx.fillStyle = '#451A03';
    ctx.font = `600 ${Math.round(12 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    lines.slice(0, 2).forEach((ln, idx) => {
      ctx.fillText(ln, cardX + pad, mapTop + mapH + 10 * s + idx * 16 * s, cardW - pad * 2);
    });

    if (detail.highlightClue) {
      ctx.fillStyle = '#92400E';
      ctx.font = `700 ${Math.round(11 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.fillText(detail.highlightClue, cardX + pad, cardY + cardH - pad - 14 * s, cardW - pad * 2);
    }
  } else {
    // Cream Letter / Open Book Page
    const isBook = detail.kind === 'book';
    ctx.fillStyle = isBook ? '#FAF6EC' : '#FBF3E2';
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, Math.round(16 * s));
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = isBook ? '#854D0E' : '#C28E5C';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner stationery border
    ctx.strokeStyle = 'rgba(180, 120, 70, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cardX + 8, cardY + 8, cardW - 16, cardH - 16, Math.round(11 * s));
    ctx.stroke();

    // Crimson Wax Seal (for letter) or Bookmark Ribbon (for book)
    if (isBook) {
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(cardX + cardW - pad - 22 * s, cardY + 8, 16 * s, 32 * s);
    } else {
      const sealX = cardX + cardW - pad - 18 * s;
      const sealY = cardY + pad + 18 * s;
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.arc(sealX, sealY, 17 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FCA5A5';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FEE2E2';
      ctx.font = `800 ${Math.round(11 * s)}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(heroName.charAt(0).toUpperCase(), sealX, sealY);
    }

    // Header tag + Title
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#B45309';
    ctx.font = `700 ${Math.round(10.5 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText((detail.appOrHeader || 'LETTER').toUpperCase(), cardX + pad, cardY + pad);

    ctx.fillStyle = '#291D15';
    ctx.font = `800 ${Math.round(15 * s)}px Georgia, serif`;
    ctx.fillText(
      detail.senderOrTitle || heroName,
      cardX + pad,
      cardY + pad + 18 * s,
      cardW - pad * 3 - 20 * s,
    );

    // Subtle ruled lines
    let textY = cardY + pad + 48 * s;
    const bodyLines = detail.bodyLines && detail.bodyLines.length > 0
      ? detail.bodyLines
      : detail.messages.map((m) => `${m.senderName}: ${m.text}`);

    ctx.font = `500 ${Math.round(12.5 * s)}px Georgia, serif`;
    const lh = Math.round(18 * s);
    bodyLines.slice(0, 4).forEach((rawLine, idx) => {
      const lineReveal = Math.min(
        1,
        Math.max(0, (sceneProgress - (0.12 + idx * 0.16)) / 0.14),
      );
      if (lineReveal <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = eased * lineReveal;
      const wrapped = wrapLines(ctx, rawLine, cardW - pad * 2, 2);
      wrapped.forEach((wl) => {
        if (textY + lh > cardY + cardH - 52 * s) return;
        ctx.fillStyle = '#3B2B22';
        ctx.fillText(wl, cardX + pad, textY);
        ctx.strokeStyle = 'rgba(180, 140, 100, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cardX + pad, textY + lh - 2);
        ctx.lineTo(cardX + cardW - pad, textY + lh - 2);
        ctx.stroke();
        textY += lh;
      });
      textY += 4 * s;
      ctx.restore();
    });

    if (detail.highlightClue) {
      const boxH = Math.round(32 * s);
      const boxY = cardY + cardH - boxH - pad;
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.roundRect(cardX + pad, boxY, cardW - pad * 2, boxH, Math.round(8 * s));
      ctx.fill();
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#92400E';
      ctx.font = `700 ${Math.round(11 * s)}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.fillText(
        detail.highlightClue,
        cardX + pad + 10 * s,
        boxY + boxH / 2,
        cardW - pad * 2 - 20 * s,
      );
    }
  }

  ctx.restore();
}
