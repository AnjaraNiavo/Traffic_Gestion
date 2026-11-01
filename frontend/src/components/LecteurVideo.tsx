export default function LecteurVideo() {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <video
        src={import.meta.env.VITE_VIDEO_ORIGINALE_URL || "/api/medias/source/"}
        autoPlay
        loop
        playsInline
        muted
        preload="auto"
        className="aspect-video w-full bg-black object-contain"
        data-testid="video-source"
      />
      <video
        src={import.meta.env.VITE_VIDEO_YOLO_URL || "/api/medias/annotee/"}
        autoPlay
        loop
        playsInline
        muted
        preload="auto"
        className="aspect-video w-full bg-black object-contain"
        data-testid="video-annotee"
      />
    </div>
  )
}
