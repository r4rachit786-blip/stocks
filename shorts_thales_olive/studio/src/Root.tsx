// Registers the video chosen by the VIDEO env var (render.command asks). Story = src/videos/<VIDEO>/.
import {Composition} from 'remotion';
import {Video, TOTAL} from './engine/render/Video';
import {ModelView} from './engine/check/ModelView';
export const Root = () => (<>
  <Composition id="Video" component={Video} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="World" component={Video} durationInFrames={TOTAL} fps={30} width={1920} height={1080} />
  <Composition id="Preview" component={Video} durationInFrames={TOTAL} fps={30} width={540} height={960} />
  <Composition id="ModelView" component={ModelView} durationInFrames={1} fps={30} width={1920} height={1280} defaultProps={{file: 'art/models/cart.glb'}} />
</>);
