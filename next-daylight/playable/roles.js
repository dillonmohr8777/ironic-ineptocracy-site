// Local roles belong to individual story beats. Do not use the current player
// or the last person added to the scene to decide who is speaking.
export function roleAt(stage, goal, foreign) {
  if (goal.prop !== 'person') return null
  if (stage.type === 'motel' && goal === stage.goals[0]) return ['ruth','Desk clerk']
  if (!foreign) return stage.lead==='javon' ? ['darnell','Darnell'] : ['javon','Javon']
  if (stage.type === 'base') return ['darnell','Darnell']
  if (stage.type === 'square') return ['ellis','Runner']
  if (stage.type === 'ruins') return ['porter','Private']
  return ['kit',stage.type==='port'?'Private':'Rear guard']
}
