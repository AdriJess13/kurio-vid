import {Pose, stackSheet, V2} from './walk';
import {pathD, smoothD, View2D} from './view2d';

/** Line-art description of the worker (for dotted / hairline styles). */
export const workerLines = (pose: Pose, v: View2D) => {
  const S = v.s;
  const k = v.scale;
  const lean = pose.lean;
  const ax = {x: Math.sin(lean), y: Math.cos(lean)};
  const nx = {x: ax.y, y: -ax.x};
  const at = (up: number, fwd: number) => S({x: pose.hip.x + ax.x * up + nx.x * fwd, y: pose.hip.y + ax.y * up + nx.y * fwd});
  const head = S(pose.head);
  const hr = pose.headR * k;
  const chain = (a: V2[]) => pathD(a.map(S));
  const leg = (l: Pose['nearLeg']) => `${chain([l.hip, l.knee, l.ankle])} ${pathD([S(l.heel), S(l.toe)])}`;
  const arm = (a: Pose['farArm']) => chain([a.shoulder, a.elbow, a.hand]);
  const st = pose.stack;
  const papers = Array.from({length: st.count}, (_, i) => {
    const sp = S(stackSheet(st, i));
    return `M${sp.x - (st.width * k) / 2} ${sp.y - i * 5} h${st.width * k}`;
  }).join(' ');
  return {
    farArm: arm(pose.farArm),
    farLeg: leg(pose.farLeg),
    nearLeg: leg(pose.nearLeg),
    nearArm: arm(pose.nearArm),
    torso: `${smoothD([at(-0.03, -0.1), at(0.3, -0.13), at(0.54, -0.07)])} ${smoothD([at(-0.03, 0.11), at(0.36, 0.14), at(0.52, 0.1)])} M${at(-0.03, -0.1).x} ${at(-0.03, -0.1).y} L${at(-0.03, 0.11).x} ${at(-0.03, 0.11).y}`,
    tie: pathD([at(0.5, 0.1), at(0.2, 0.15), at(0.15, 0.12), at(0.2, 0.11)], true),
    neck: pathD([S(pose.neck), at(0.5, 0.0)]),
    head,
    hr,
    papers,
    joints: [
      pose.nearLeg.hip,
      pose.nearLeg.knee,
      pose.nearLeg.ankle,
      pose.farLeg.knee,
      pose.farLeg.ankle,
      pose.nearArm.shoulder,
      pose.nearArm.elbow,
      pose.nearArm.hand,
      pose.farArm.elbow,
      pose.farArm.hand,
      pose.neck,
    ].map(S),
  };
};
