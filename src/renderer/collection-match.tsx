import {useCollection} from './collection-provider';
import {missingCards} from '../deckscape/lib/collection';
import type {Card,Entry} from '../deckscape/lib/types';
export function CollectionMatch({cards,entries}:{cards:Card[];entries:Entry[]}){
  const collection=useCollection();if(!collection?.ready)return null;
  const missing=missingCards(entries,collection.entries,cards).filter(card=>card.missing>0);
  return <details className="collection-match"><summary>{missing.length ? missing.reduce((sum,card)=>sum+card.missing,0)+' cards missing from your collection' : 'Your collection covers this deck'}</summary>{missing.length ? <ul>{missing.map(card=><li key={card.name}>{card.name}: {card.owned} owned / {card.required} required ({card.missing} missing)</li>)}</ul>:<p>You own the cards in this deck.</p>}<a href="#/collection">Edit collection</a></details>;
}
