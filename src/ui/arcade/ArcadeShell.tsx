import type { ReactNode, RefObject } from "react";

export function ArcadeShell(props: {
  readonly gameId: string;
  readonly latin: string;
  readonly title: string;
  readonly status: string;
  readonly scoreLabel: string;
  readonly stats: string;
  readonly stageWidth: number;
  readonly rootRef: RefObject<HTMLElement | null>;
  readonly canvasRef: RefObject<HTMLCanvasElement | null>;
  readonly children?: ReactNode;
}): ReactNode {
  return (
    <section className="puzzle-layout arcade-layout" data-testid={`${props.gameId}-board`} ref={props.rootRef}>
      <div className="puzzle-panel">
        <header className="puzzle-head">
          <div>
            {props.latin ? <div className="latin-name">{props.latin}</div> : null}
            <h2>{props.title}</h2>
          </div>
          <div className="puzzle-scores">
            <span data-testid={`${props.gameId}-score`}>{props.scoreLabel}</span>
          </div>
        </header>
        <p className="puzzle-status" data-testid={`${props.gameId}-status`} role="status">
          {props.status}
        </p>
        <div className="arcade-stage" style={{ width: `min(100%, ${props.stageWidth}px)` }}>
          <canvas ref={props.canvasRef} className="arcade-canvas" aria-hidden="true" />
        </div>
        <div className="puzzle-bar">{props.children}</div>
        <p className="puzzle-stats" data-testid="arcade-stats">
          {props.stats}
        </p>
      </div>
    </section>
  );
}

export function HoldButton(props: {
  readonly testId: string;
  readonly label: string;
  readonly onDown: () => void;
  readonly onUp: () => void;
}): ReactNode {
  return (
    <button
      type="button"
      data-testid={props.testId}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        props.onDown();
      }}
      onPointerUp={props.onUp}
      onPointerCancel={props.onUp}
    >
      {props.label}
    </button>
  );
}
