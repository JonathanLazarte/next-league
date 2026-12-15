"use client";

import "./champions.css"
import { useState, memo } from "react";
import Tooltip from "@/components/tooltips/ChampionTooltip/ChampionTooltip";
import ChampionDetailModal from "@/components/ChampionDetailModal/ChampionDetailModal";
import VirtualChampionsGrid from "@/components/virtual-grids/VirtualChampionsGrid";
import Filters from './components/Filters'
import EmptyChampionsState from "./components/EmptyChampionsState";
import useChampionHoverTooltip from "./hooks/useChampionHoverTooltip";
import useChampionsFilter from "./hooks/useChampionsFilter";
import { Champion } from "@/types/champion";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/hooks/useI18n";
import Loading from "@/components/Loading/Loading";



export default memo(function Champions() {

  const [selectedChampion, setSelectedChampion] = useState(null);


  const {
    onHoverEnd,
    onHoverStart,
    hoveredChampion,
    tooltipPosRef,
    tooltipPos,
    tooltipRef,
    handleScroll,
    cancel,
    setHoveredChampion,
    currentDelayType
  } = useChampionHoverTooltip()

  const handleChampionClick = (champion: Champion) => {
    cancel();
    setHoveredChampion(null);
    setSelectedChampion(championFull[champion.id]);
  };

  const handleCloseModal = () => {
    setSelectedChampion(null);
  };

  const { offline } = useAuth();
  const { t } = useI18n();
  const { groupedChampions, userChampions, isLoadingChampionsData, loading, championFull, championsData, filterState, setters } = useChampionsFilter()




  return (
    <div className="collection-champions-wrapper">
      <div
        className="collection-champions-content"
        style={{ pointerEvents: `${selectedChampion ? "none" : "unset"}` }}
      >
        <Filters
          setSearchKeys={setters.setSearchKeys}
          inCollection={filterState.inCollection}
          setInCollection={setters.setInCollection}
          groupedBy={filterState.groupedBy}
          setGroupedBy={setters.setGroupedBy}
          sortedBy={filterState.sortedBy}
          setSortedBy={setters.setSortedBy}
        />
        {Object.keys(groupedChampions).length > 0 ? (
          <VirtualChampionsGrid
            onHoverStart={onHoverStart}
            onHoverEnd={onHoverEnd}
            tooltipPosRef={tooltipPosRef}
            groupedChampions={groupedChampions}
            handleChampionClick={handleChampionClick}
            userChampions={userChampions}
            tooltipRef={tooltipRef}
            handleScroll={handleScroll}
            groupedBy={filterState.groupedBy}
          />
        ) : null}
        {offline && !championsData && (
          <p className="collection-server-wait">{t("collection.waitingServer")}</p>
        )}
        {!offline && !championsData && isLoadingChampionsData && <Loading />}
        <EmptyChampionsState loading={loading} isLoadingChampionsData={isLoadingChampionsData} championsData={championFull} groupedChampions={groupedChampions} />
      </div>

      {/* Champion Detail Modal */}
      {selectedChampion ? (
        <ChampionDetailModal
          champion={selectedChampion}
          onClose={handleCloseModal}
        />
      ) : null}
      {!selectedChampion && hoveredChampion ? (
        <Tooltip
          currentDelayType={currentDelayType}
          content={{
            championName: hoveredChampion?.name,
            masteryLevel: 1,
            masteryPoints: 0,
            maxSeasonRating: "N/D",
            startInfo: "A",
            eternals: ["eternalSeries1", "eternalSeries2", "eternalStarter"],
            freeToPlay: false,
          }}
          ref={tooltipRef}
          tooltipPos={tooltipPos}
        />
      ) : null}
    </div>
  );
});
