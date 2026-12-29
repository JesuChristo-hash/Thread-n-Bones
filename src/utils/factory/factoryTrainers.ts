import type { TypeId } from './factoryTypes';

/** Battle Factory: who stands across the floor. They rent like you do, so what they bring is anybody's guess. */
export interface Trainer {
  id: string;
  name: string;
  title: string;
  /** Which painted room they are met in */
  room: TypeId;
  hello: string;
  /** Said when beaten */
  beaten: string;
  /** Said when they beat you */
  wins: string;
}

const row = (id: string, name: string, title: string, room: TypeId, hello: string, beaten: string, wins: string): Trainer => ({ id, name, title, room, hello, beaten, wins });

export const TRAINERS: Trainer[] = [
  row('osk', 'Osk', 'Stoker, Boiler Two', 'Fire', 'Mind the grate. Mind the floor. Mind the dog.', 'Out. Well. It was a cold morning anyway.', 'You get used to the smell of singed coat.'),
  row('merrin', 'Merrin Tay', 'Sluice Keeper', 'Water', 'The drains only run one way, and you are standing in it.', 'Low tide. It comes back, you know.', 'Down you go. Mind the filter.'),
  row('pell', 'Brother Pell', 'Gardener, No Permit', 'Grass', 'None of these were planted. I only stopped pulling them up.', 'Cut back to the root. That is how you get more.', 'Good soil. You will make good soil.'),
  row('hadde', 'Hadde', 'Night Electrician', 'Electric', 'The lights flicker when they are pleased. Look, they are pleased.', 'Blown. I had a spare fuse and I used it on the kettle.', 'Do not touch anything on the way out.'),
  row('quill', 'Dr Quill', 'Insect House', 'Bug', 'There were forty this morning. Do count your sleeves later.', 'You stepped on the good one.', 'They like you. They are bringing you home.'),
  row('grole', 'Grole', 'Ex-Quarryman', 'Rock', 'I hit rocks for thirty years. Then one hit back, and I hired it.', 'Rubble. Well, I know what to do with rubble.', 'Stone is patient. So am I.'),
  row('ansel', 'Ansel Vey', 'Undertaker by Post', 'Ghost', 'Your parcel arrived. It has been knocking.', 'Returned to sender.', 'Sign here. And here. And lie down there.'),
  row('tibbet', 'Tibbet', 'Pit Champion, Retired Twice', 'Fighting', 'Third time I retire will be the good one.', 'That is it. Retired. See you Thursday.', 'Still got it. Somebody write it down.'),
  row('oriel', 'Sister Oriel', 'Listens at Walls', 'Psychic', 'You were going to say good evening. Good evening.', 'I saw this. I hoped I had seen it wrong.', 'You knew too, I think. Just before.'),
  row('fenn', 'Fenn Marrow', 'Frozen Goods', 'Ice', 'Shut the door. It is not for my sake.', 'It is thawing. All of it is thawing.', 'We have a shelf for you.'),
  row('dace', 'Dace', 'Rat Catcher', 'Poison', 'They pay me by the tail, so I stopped catching the good ones.', 'All right. You can have the tail money.', 'Under the floor with you.'),
  row('ulla', 'Ulla Brand', 'Keeps the Old Eggs', 'Dragon', 'I was told it was a goose egg. I was told that by a man with no hands.', 'It will sulk for a century now. Thank you.', 'It is only playing. You would know if it was not.'),
  row('corrie', 'Corrie Finch', 'Rooftop Post', 'Flying', 'I can see your house from up there. I can see what you left on.', 'Grounded. My mother will be thrilled.', 'Look up more.'),
  row('imre', 'Imre', 'Scrap Counter', 'Steel', 'Every one of them was something else first. So were you.', 'Dented. That comes out. Mostly.', 'By weight, you come to very little.'),
  row('bette', 'Old Bette', 'Kennel Mistress', 'Normal', 'They only bite people I look at.', 'Heel. Heel, I said. Oh, they are tired, the loves.', 'Good dogs. Drop it. Drop it. Good dogs.'),
  row('sabine', 'Sabine Loess', 'Tunnel Surveyor', 'Ground', 'This floor is on my map as a door.', 'I will have to redraw that.', 'Watch your step. No, the other one.'),
  row('wick', 'Wick', 'Holds the Lantern', 'Psychic', 'Things gather round me. I have stopped asking what.', 'Gone out. Do you hear them leaving?', 'Stay close to the light. Closer.'),
];

export const BRAIN: Trainer = row('brain', 'Foreman Nought', 'The Factory Head', 'Psychic',
  'I have read your file. I am in most of it. I drew mine off the shelf this morning, as you did.',
  'Noted. Corrected. You will find the next round adjusted.',
  'As scheduled.');

export const getTrainer = (id: string): Trainer => (id === BRAIN.id ? BRAIN : TRAINERS.find(t => t.id === id)!);
