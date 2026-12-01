'use strict';

const minutesInDay = 1440;

function segments(block) {
  return block.days.flatMap(originDay => {
    if (block.end > block.start) {
      return [{ block, day: originDay, originDay, start: block.start, end: block.end }];
    }
    const first = { block, day: originDay, originDay, start: block.start, end: minutesInDay };
    if (!block.end) return [first];
    return [first, { block, day: (originDay + 1) % 7, originDay, start: 0, end: block.end }];
  });
}

function scheduleOf(blocks) {
  const days = Array.from({ length: 7 }, () => []);
  for (const block of blocks) {
    for (const item of segments(block)) days[item.day].push(item);
  }
  for (const items of days) items.sort((a, b) => a.start - b.start);
  return days;
}

function sameOccurrence(item, occurrence) {
  return item.block.id === occurrence.id && item.originDay === occurrence.from;
}

function blockLength(block) {
  return (block.end - block.start + minutesInDay) % minutesInDay;
}

function moveOccurrence(blocks, occurrence, to, position, makeId) {
  const { id, from } = occurrence;
  const original = blocks.find(block => block.id === id && block.days.includes(from));
  if (!original) return { error: 'moveUnavailable' };

  const items = scheduleOf(blocks)[to].filter(item => !sameOccurrence(item, occurrence));
  if (!Number.isInteger(position) || position < 0 || position > items.length) return { error: 'moveUnavailable' };
  if (from === to && position === items.filter(item => item.start < original.start).length) return { same: true };

  const previous = items[position - 1];
  const next = items[position];
  const length = blockLength(original);
  const start = next ? Math.max(previous?.end ?? 0, next.start - length) : previous?.end ?? original.start;
  if (start >= minutesInDay) return { error: 'moveUnavailable' };

  let end = start + length;
  const changes = [{ id, from, to, start }];
  for (const item of items.slice(position)) {
    if (item.start >= end) break;
    if (item.originDay !== to || end >= minutesInDay) return { error: 'moveUnavailable' };
    changes.push({ id: item.block.id, from: to, to, start: end });
    end += blockLength(item.block);
  }

  const changesByBlock = new Map();
  for (const change of changes) {
    const slots = changesByBlock.get(change.id) ?? [];
    slots.push(change);
    changesByBlock.set(change.id, slots);
  }
  const updated = new Map();
  const result = blocks.flatMap(block => {
    const slots = changesByBlock.get(block.id);
    if (!slots) return [block];
    const remaining = block.days.filter(index => !slots.some(slot => slot.from === index));
    const entries = remaining.length ? [{ ...block, days: remaining }] : [];
    for (const slot of slots) {
      const entry = {
        ...block, id: entries.length ? makeId() : block.id, days: [slot.to],
        start: slot.start, end: (slot.start + blockLength(block)) % minutesInDay,
      };
      entries.push(entry);
      updated.set(slot, entry);
    }
    return entries;
  });
  if (scheduleOf(result).some(itemsOfDay => itemsOfDay.some((item, index) => index > 0 && itemsOfDay[index - 1].end > item.start))) {
    return { error: 'moveUnavailable' };
  }
  const touched = changes.map(change => updated.get(change));
  return { blocks: result, moved: touched[0], touched, shifted: changes.length - 1 };
}
