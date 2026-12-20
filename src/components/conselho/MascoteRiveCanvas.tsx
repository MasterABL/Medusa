'use client';

import React, { useEffect } from 'react';
import { useRive, useStateMachineInput, Layout, Fit, Alignment } from '@rive-app/react-canvas';
import type { MascotMood } from './MascotesIA';

interface MascoteRiveCanvasProps {
  src: string;
  stateMachine?: string;
  mood: MascotMood;
  lookX: number; // -1..1
  lookY: number; // -1..1
  className?: string;
}

/**
 * Runtime real do Rive (@rive-app/react-canvas).
 * Conecta automaticamente os estados (alegre, pensativo, alerta, comemorando, falando)
 * e o rastreamento de olhos (lookX, lookY de 0 a 100) à State Machine do arquivo .riv.
 */
export function MascoteRiveCanvas({
  src,
  stateMachine = 'State Machine 1',
  mood,
  lookX,
  lookY,
  className,
}: MascoteRiveCanvasProps) {
  const { rive, RiveComponent } = useRive({
    src,
    stateMachines: stateMachine,
    autoplay: true,
    layout: new Layout({
      fit: Fit.Contain,
      alignment: Alignment.Center,
    }),
  });

  const alegreInput = useStateMachineInput(rive, stateMachine, 'alegre');
  const pensativoInput = useStateMachineInput(rive, stateMachine, 'pensativo');
  const alertaInput = useStateMachineInput(rive, stateMachine, 'alerta');
  const comemorandoInput = useStateMachineInput(rive, stateMachine, 'comemorando');
  const falandoInput = useStateMachineInput(rive, stateMachine, 'falando');
  const lookXInput = useStateMachineInput(rive, stateMachine, 'lookX');
  const lookYInput = useStateMachineInput(rive, stateMachine, 'lookY');

  useEffect(() => {
    if (alegreInput) alegreInput.value = mood === 'alegre';
    if (pensativoInput) pensativoInput.value = mood === 'pensativo';
    if (alertaInput) alertaInput.value = mood === 'alerta';
    if (comemorandoInput) comemorandoInput.value = mood === 'comemorando';
    if (falandoInput) falandoInput.value = mood === 'falando';
  }, [mood, alegreInput, pensativoInput, alertaInput, comemorandoInput, falandoInput]);

  useEffect(() => {
    // Normaliza -1..1 para 0..100 (padrão de Blend State 1D/2D no Rive)
    if (lookXInput) lookXInput.value = Math.round(((lookX + 1) / 2) * 100);
    if (lookYInput) lookYInput.value = Math.round(((lookY + 1) / 2) * 100);
  }, [lookX, lookY, lookXInput, lookYInput]);

  return <RiveComponent className={className} />;
}
