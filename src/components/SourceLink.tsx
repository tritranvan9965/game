import React from 'react';
import { SOURCES } from '../data/sources';

export const SourceLink: React.FC<{ id: string }> = ({ id }) => {
  const s = SOURCES[id];
  return (
    <span>
      <span className="text-[#D49B42]">{s.kind}: </span>
      <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[#E8C547] break-words">
        {s.title}
      </a>
      {s.note && <span className="italic"> ({s.note})</span>}
    </span>
  );
};
