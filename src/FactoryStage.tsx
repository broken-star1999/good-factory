import type { CSSProperties } from "react";
import type { ProductionEvent } from "./game";
import "./factory-stage.css";

type Station = "intake" | "process" | "inspection" | "repair" | "shipping";

type Pieces = {
  manufactured: number;
  passed: number;
  reworked: number;
  shipped: number;
};

export type FactoryStageProps = {
  phase: "idle" | "running" | "complete";
  activeStage?: Station;
  pieces?: Pieces;
  events?: readonly ProductionEvent[];
  caption?: string;
  installed?: number;
  variant?: "play" | "title";
};

const stations = [
  { id: "intake", label: "进料", position: 13 },
  { id: "process", label: "加工", position: 37 },
  { id: "inspection", label: "质检", position: 63 },
  { id: "shipping", label: "装箱", position: 87 },
] as const;

const stationStatus: Record<Station, string> = {
  intake: "来料入线",
  process: "工序执行中",
  inspection: "记录首检结果",
  repair: "返修与复检",
  shipping: "成品入库",
};

const noPieces: Pieces = { manufactured: 0, passed: 0, reworked: 0, shipped: 0 };

type CargoKind = "raw" | "good" | "reject" | "rework" | "held" | "carton";
type Cargo = { kind: CargoKind; position: number; row: number };

function cargo(count: number, kind: CargoKind, start: number, end: number, columnsOnBelt = 6): Cargo[] {
  if (count <= 0) return [];
  const rows = Math.ceil(count / columnsOnBelt);
  const columns = Math.ceil(count / rows);
  return Array.from({ length: count }, (_, index) => ({
    kind,
    row: Math.floor(index / columns),
    position: start + ((index % columns + .5) * (end - start)) / columns,
  }));
}

function countEvents(events: readonly ProductionEvent[], stage: ProductionEvent["stage"], tone?: ProductionEvent["tone"]) {
  return events.reduce((total, event) => (
    event.stage === stage && (!tone || event.tone === tone) ? total + event.count : total
  ), 0);
}

function loadBelts(
  phase: FactoryStageProps["phase"],
  variant: FactoryStageProps["variant"],
  stage: Station,
  pieces: Pieces,
  events: readonly ProductionEvent[],
) {
  const current = events.at(-1);
  const repairedOnBelt = current?.stage === "retest" ? current.tone === "good" : false;
  const cartons = phase === "complete" || stage === "shipping" ? cargo(pieces.shipped, "carton", 63, 99) : [];

  if (phase === "idle") {
    return { main: variant === "title" ? [...cargo(4, "raw", 4, 54), ...cargo(3, "good", 65, 98)] : [], repair: [] };
  }
  if (phase === "complete" || stage === "shipping") {
    return { main: cartons, repair: [] };
  }
  if (stage === "process") {
    return { main: cargo(pieces.manufactured, "raw", 7, 70), repair: [] };
  }
  if (stage === "inspection") {
    const held = events.find(event => event.stage === "inspection" && event.title === "未检品留厂")?.count ?? 0;
    const rejected = countEvents(events, "inspection", "bad") - held;
    const inRepair = Math.max(0, rejected - countEvents(events, "repair", "info"));
    const awaitingInspection = Math.max(0, pieces.manufactured - pieces.passed - rejected - held);
    return {
      main: [
        ...cargo(awaitingInspection, "raw", 19, 59),
        ...cargo(pieces.passed + pieces.reworked, "good", 62, 99),
        ...cargo(held, "held", 19, 59),
      ],
      repair: cargo(inRepair, "reject", 63, 89),
    };
  }
  if (stage === "repair") {
    const kind = current?.tone === "bad" ? "held" : repairedOnBelt ? "good" : "rework";
    return {
      main: cargo(pieces.passed + pieces.reworked - (repairedOnBelt ? current?.count ?? 0 : 0), "good", 62, 99),
      repair: cargo(current?.count ?? pieces.reworked, kind, 63, 89),
    };
  }
  return { main: [], repair: [] };
}

function CargoTrack({ units, route }: { units: Cargo[]; route: "main" | "repair" }) {
  return (
    <div className="gf-cargo-track" data-route={route}>
      {units.map(({ kind, position, row }, index) => (
        <span
          className="gf-cargo"
          data-kind={kind}
          key={index}
          style={{
            "--gf-position": `${position}%`,
            "--gf-row": `${row * 11}px`,
            "--gf-delay": `${Math.min(index, 7) * 31}ms`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

function Machine({ station }: { station: Exclude<Station, "repair"> }) {
  if (station === "intake") {
    return (
      <div className="gf-machine gf-feeder">
        <span className="gf-machine-base" />
        <span className="gf-feeder-body" />
        <span className="gf-feeder-top" />
        <span className="gf-feeder-slot" />
        <span className="gf-feeder-window"><i /><i /><i /></span>
        <span className="gf-feeder-chute" />
        <span className="gf-feeder-lamp"><i /></span>
      </div>
    );
  }

  if (station === "process") {
    return (
      <div className="gf-machine gf-press">
        <span className="gf-machine-base" />
        <span className="gf-press-upright" />
        <span className="gf-press-crown" />
        <span className="gf-press-ram" />
        <span className="gf-press-tool" />
        <span className="gf-press-jig" />
        <span className="gf-press-control"><i /><i /></span>
        <span className="gf-press-hazard" />
      </div>
    );
  }

  if (station === "inspection") {
    return (
      <div className="gf-machine gf-scanner">
        <span className="gf-machine-base" />
        <span className="gf-scanner-left" />
        <span className="gf-scanner-right" />
        <span className="gf-scanner-top" />
        <span className="gf-scanner-display"><i /><i /><i /></span>
        <span className="gf-scanner-beam" />
      </div>
    );
  }

  return (
    <div className="gf-machine gf-packer">
      <span className="gf-machine-base" />
      <span className="gf-packer-post" />
      <span className="gf-packer-rail" />
      <span className="gf-packer-hoist" />
      <span className="gf-packer-crate"><i /><i /><i /></span>
      <span className="gf-packer-crate gf-packer-crate-back"><i /><i /><i /></span>
    </div>
  );
}

export function FactoryStage({
  phase,
  activeStage,
  pieces: totals = noPieces,
  events = [],
  caption,
  installed = 0,
  variant = "play",
}: FactoryStageProps) {
  const running = phase === "running";
  const stage = activeStage ?? "intake";
  const pieces = running && events.length ? {
    manufactured: countEvents(events, "forming"),
    passed: countEvents(events, "inspection", "good"),
    reworked: countEvents(events, "retest", "good"),
    shipped: countEvents(events, "shipping"),
  } : totals;
  const loads = loadBelts(phase, variant, stage, pieces, events);
  const repairing = running && (stage === "repair" || loads.repair.length > 0);
  const animationKey = running ? events.at(-1)?.id ?? stage : phase;
  const status = running ? stationStatus[stage] : phase === "complete" ? "本班已完成" : "等待开工";

  return (
    <section className="gf-factory" data-phase={phase} data-variant={variant} aria-label="生产线">
      <div className="gf-factory-heading">
        <div className="gf-factory-title">
          <span className="gf-factory-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>装配产线</span>
        </div>
        <span className="gf-factory-status"><i aria-hidden="true" />{status}</span>
      </div>

      <div className="gf-floor" data-stage={running ? stage : undefined} aria-hidden="true">
        <div className="gf-floor-pad" />
        <div className="gf-floor-edge gf-floor-edge-left" />
        <div className="gf-floor-edge gf-floor-edge-right" />
        <div className="gf-rework-route" data-active={repairing} />
        <div className="gf-main-belt">
          <div className="gf-belt-surface" />
        </div>
        <CargoTrack key={`${animationKey}-main`} route="main" units={loads.main} />
        <CargoTrack key={`${animationKey}-repair`} route="repair" units={loads.repair} />

        {stations.map((station) => (
          <div
            className="gf-station"
            data-active={running && stage === station.id}
            key={station.id}
            style={{ "--gf-station-position": `${station.position}%` } as CSSProperties}
          >
            <Machine station={station.id} />
            <span className="gf-station-label"><i />{station.label}</span>
          </div>
        ))}

        <div className="gf-repair-station" data-active={repairing}>
          <span className="gf-repair-icon"><i /><i /></span>
          <span>返修支线</span>
        </div>
        <span className="gf-floor-legend"><i />合格入库</span>
      </div>

      {variant === "play" && (
        <div className="gf-factory-footer">
          <div className="gf-factory-event" role="status">
            <strong>{caption || status}</strong>
            {!caption && !running && phase !== "complete" && <span>{installed ? `${installed} 件设备已安装` : "选好工序牌后开工"}</span>}
          </div>
          <dl className="gf-factory-metrics" aria-label="产线数据">
            <div><dt>加工</dt><dd>{pieces.manufactured}</dd></div>
            <div><dt>首检</dt><dd>{pieces.passed}</dd></div>
            <div><dt>返修</dt><dd>{pieces.reworked}</dd></div>
            <div><dt>装箱</dt><dd>{pieces.shipped}</dd></div>
          </dl>
        </div>
      )}
    </section>
  );
}
