"use client";

import type { GalleryItem } from "@/lib/types";
import PhotoWall from "./PhotoWall";

/** 甜品站：只保留「互送的礼物」一个板块，所有照片都显示 */
export default function DessertTabs({ items }: { items: GalleryItem[] }) {
  const list = [...items].sort((a, b) => a.order - b.order);

  return (
    <div className="dessert-shell">
      <div className="dessert-board">
        <div className="dessert-board__head">
          <h2 className="zone-section__title">互送的礼物</h2>
          <p className="dessert-board__note">{list.length} 张</p>
        </div>
        <PhotoWall
          items={list}
          pageSize={12}
          variant="grid"
          emptyText="这个分区还没开张，等我把照片整理好。"
        />
      </div>
    </div>
  );
}
