import { publications } from '../data/site';

export function ResearchSummary({ text, onCitation }: { text: string; onCitation: (id: string) => void }) {
  return <>{text.split(/(\*\*[^*]+\*\*|\{cite:[a-z0-9-]+\})/g).map((part, index) => {
    if (part.startsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    const citation = part.match(/^\{cite:([a-z0-9-]+)\}$/);
    if (!citation) return part;
    const publication = publications.find(p => p.id === citation[1]);
    if (!publication) return null;
    return <a key={index} className="inline-citation" href={`#pub-${publication.id}`} title={publication.title} aria-label={`Reference ${publications.length - publications.indexOf(publication)}: ${publication.title}`} onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); onCitation(publication.id);
    }}>[{publications.length - publications.indexOf(publication)}]</a>;
  })}</>;
}
