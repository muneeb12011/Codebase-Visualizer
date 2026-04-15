import { useRef, useEffect, useCallback, useState, forwardRef, useImperativeHandle } from "react";
import ForceGraph2D from "react-force-graph-2d";
import { getLanguageColor } from "@/lib/utils";
import type { GraphData, GraphNode } from "@/lib/api";

interface Props {
  data: GraphData;
  onNodeClick: (node: GraphNode) => void;
  selectedNodeId?: string;
  highlightIds?: Set<string>;
}

export const CodeGraph = forwardRef<any, Props>(
  ({ data, onNodeClick, selectedNodeId, highlightIds }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const graphRef = useRef<any>(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

    const circularSet = new Set(data.circularDependencies.flat());

    useImperativeHandle(ref, () => ({
      zoomToFit: () => graphRef.current?.zoomToFit(400),
      zoom: (k: number) => graphRef.current?.zoom(k),
    }));

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const obs = new ResizeObserver((entries) => {
        const { width, height } = entries[0].contentRect;
        setDimensions({ width, height });
      });
      obs.observe(el);
      setDimensions({ width: el.clientWidth, height: el.clientHeight });
      return () => obs.disconnect();
    }, []);

    const graphData = {
      nodes: data.nodes.map((n) => ({ ...n })),
      links: data.edges.map((e) => ({ source: e.source, target: e.target })),
    };

    const nodeCanvasObject = useCallback(
      (node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
        const isSelected = node.id === selectedNodeId;
        const isCircular = circularSet.has(node.id);
        const isHighlighted = highlightIds ? highlightIds.has(node.id) : true;
        const isFiltered = highlightIds ? !highlightIds.has(node.id) : false;

        const r = Math.max(3.5, Math.min(10, Math.sqrt(node.linesOfCode ?? 100) / 2));

        // Dimmed (filtered out)
        if (isFiltered) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
          ctx.fillStyle = "rgba(30,30,60,0.5)";
          ctx.fill();
          return;
        }

        // Glow for selected / circular
        if (isSelected || isCircular) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, r + 5, 0, 2 * Math.PI);
          const gradient = ctx.createRadialGradient(node.x, node.y, r, node.x, node.y, r + 5);
          gradient.addColorStop(0, isCircular ? "rgba(239,68,68,0.3)" : "rgba(99,102,241,0.3)");
          gradient.addColorStop(1, "transparent");
          ctx.fillStyle = gradient;
          ctx.fill();
        }

        // Node circle
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
        const baseColor = isCircular
          ? "#ef4444"
          : isSelected
          ? "#818cf8"
          : getLanguageColor(node.language ?? "");
        ctx.fillStyle = isHighlighted ? baseColor : baseColor + "80";
        ctx.fill();

        // Border ring
        ctx.strokeStyle = isSelected
          ? "#ffffff"
          : isCircular
          ? "#fca5a5"
          : "rgba(255,255,255,0.12)";
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.stroke();

        // Label
        if (globalScale > 1.8 || isSelected) {
          const label = (node.id as string).split("/").pop() ?? "";
          const fontSize = Math.max(8, 11 / globalScale);
          ctx.font = `${isSelected ? "bold " : ""}${fontSize}px -apple-system, sans-serif`;
          ctx.fillStyle = isSelected ? "rgba(255,255,255,0.95)" : "rgba(203,213,225,0.8)";
          ctx.textAlign = "center";
          ctx.fillText(label, node.x, node.y + r + fontSize + 2);
        }
      },
      [selectedNodeId, circularSet, highlightIds]
    );

    const linkCanvasObject = useCallback(
      (link: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
        const src = link.source;
        const tgt = link.target;
        if (!src?.x || !tgt?.x) return;

        const srcCircular = circularSet.has(src.id);
        const tgtCircular = circularSet.has(tgt.id);
        const bothCircular = srcCircular && tgtCircular;

        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.lineTo(tgt.x, tgt.y);
        ctx.strokeStyle = bothCircular
          ? "rgba(239,68,68,0.25)"
          : "rgba(99,102,241,0.12)";
        ctx.lineWidth = bothCircular ? 1.5 : 0.8;
        ctx.stroke();
      },
      [circularSet]
    );

    return (
      <div ref={containerRef} className="w-full h-full">
        <ForceGraph2D
          ref={graphRef}
          width={dimensions.width}
          height={dimensions.height}
          graphData={graphData}
          nodeId="id"
          linkSource="source"
          linkTarget="target"
          nodeCanvasObject={nodeCanvasObject}
          nodeCanvasObjectMode={() => "replace"}
          linkCanvasObject={linkCanvasObject}
          linkCanvasObjectMode={() => "replace"}
          linkDirectionalArrowLength={3.5}
          linkDirectionalArrowRelPos={1}
          linkDirectionalParticles={2}
          linkDirectionalParticleWidth={1.5}
          linkDirectionalParticleColor={(link: any) => {
            const s = link.source?.id;
            const t = link.target?.id;
            return circularSet.has(s) && circularSet.has(t)
              ? "rgba(239,68,68,0.5)"
              : "rgba(99,102,241,0.35)";
          }}
          backgroundColor="#0a0a0f"
          onNodeClick={(node: any) => onNodeClick(node as GraphNode)}
          nodeLabel={(node: any) => {
            const complexity = node.complexity ?? 0;
            const lines = node.linesOfCode ?? 0;
            const isCirc = circularSet.has(node.id);
            return `<div style="background:#111118;border:1px solid #1e2438;border-radius:8px;padding:8px 10px;max-width:220px">
              <div style="font-mono;font-size:11px;color:#f1f5f9;margin-bottom:4px;word-break:break-all">${node.id}</div>
              <div style="font-size:11px;color:#64748b">${node.language} · ${lines} lines · complexity ${complexity}</div>
              ${isCirc ? '<div style="font-size:11px;color:#ef4444;margin-top:2px">⚠ Circular dependency</div>' : ""}
            </div>`;
          }}
          cooldownTicks={100}
          d3AlphaDecay={0.02}
          d3VelocityDecay={0.25}
          warmupTicks={50}
        />
      </div>
    );
  }
);

CodeGraph.displayName = "CodeGraph";
