"use client";

import dynamic from "next/dynamic";

const SkyParkCanvas = dynamic(() => import("./SkyParkCanvas"), {
  ssr: false,
  loading: () => (
    <div className="sky-stage">
      <div className="sky-loading">
        <span className="sky-loading__dot" />
        <p>正在把整座园子搬到云上……</p>
      </div>
    </div>
  ),
});

export default function SkyMount() {
  return <SkyParkCanvas />;
}
