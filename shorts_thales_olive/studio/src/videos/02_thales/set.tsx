// 02_thales set: the Greek olive town kit (engine/kits/greek) + story props from stage().things.
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {useGreek, GreekTown, GreekProps, type GreekMats} from '../../engine/kits/greek/town';
import {MOOD} from './look';
import type {Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '02_thales/voice.wav', bed: null};
export const useSetData = () => useGreek();
type P = {d: GreekMats | null; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({d, f, st, tod}) => !d ? null : <GreekTown m={d} f={f} tod={tod} mood={MOOD(f)} th={st.things} />;
export const SetAfter: React.FC<P> = ({d, f, st}) => !d ? null : <GreekProps m={d} th={st.things} mood={MOOD(f)} />;
