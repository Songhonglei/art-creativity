export interface Note {
  name: string
  octave: number
  frequency: number
  color: string
  duration?: number
}

export interface Chord {
  name: string
  notes: Note[]
  type: 'major' | 'minor' | 'diminished' | 'augmented' | 'seventh'
}

export interface Scale {
  name: string
  type: 'major' | 'minor' | 'pentatonic' | 'blues'
  notes: Note[]
}

export interface AudioSettings {
  volume: number
  tempo: number
  instrument: 'piano' | 'synth' | 'organ' | 'strings'
}

export interface RhythmPattern {
  name: string
  pattern: number[]
  tempo: number
}

export type NoteName = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'
export type Accidental = '#' | 'b' | '♮'

export interface MusicNote {
  note: NoteName
  accidental?: Accidental
  octave: number
  duration: number
}