import React from 'react';
import { ViewState } from '../../types';
import CameraHome from './CameraHome';
import CameraGuest from './CameraGuest';
import CameraHost from './CameraHost';

export type Navigate = (view: ViewState, slug?: string) => void;

// /camera is the introduction, /camera/host is for running events, /camera/<code> is one event
const CameraPage: React.FC<{ slug?: string; navigate: Navigate }> = ({ slug, navigate }) => {
  const open = (s?: string) => navigate(ViewState.CAMERA, s);
  if (!slug) return <CameraHome open={open} />;
  if (slug === 'host') return <CameraHost />;
  return <CameraGuest code={slug} goHome={() => open()} />;
};

export default CameraPage;
