import Image from "next/image";
import "./DashboardLoadingScreen.css";

interface DashboardLoadingScreenProps {
  label: string;
  detail?: string;
}

export default function DashboardLoadingScreen({ label, detail }: DashboardLoadingScreenProps) {
  return (
    <div className="dashboard-loading-screen flex items-center content-center justify-center w-screen min-h-screen">
      <Image
        alt=""
        width={1080}
        height={720}
        sizes="100vw"
        style={{ width: "100%" }}
        src="/loading-golden.png"
        priority
      />
      <svg
        className="hextech-loading-svg"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 769.62 776.17"
        aria-hidden="true"
      >
        <ellipse className="cls-1" cx="384.81" cy="388.09" rx="377.81" ry="381.09" />
      </svg>
      <div className="text-center absolute">
        <Image
          className="lol-logo-image"
          src="/LOL_Icon_Rendered.png"
          width={360}
          height={378}
          alt="League of Legends"
          priority
        />
        <div className="loading-underlogo">{label}</div>
        {detail ? <p className="loading-underlogo-detail">{detail}</p> : null}
      </div>
    </div>
  );
}
