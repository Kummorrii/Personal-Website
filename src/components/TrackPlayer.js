// Plays a song through the official YouTube player. Nothing loads from YouTube until a song is picked.
export default function TrackPlayer({ track, onClose }) {
  return (
    <section className="player" aria-label={`Now playing: ${track.name}`}>
      <div className="player-bar">
        <span>{track.name}</span>
        <button type="button" aria-label="Close player" onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="4" aria-hidden="true">
            <path d="M3 3l14 14M17 3L3 17" />
          </svg>
        </button>
      </div>
      <iframe
        key={track.video}
        title={`${track.name}, Zenless Zone Zero`}
        src={`https://www.youtube-nocookie.com/embed/${track.video}?autoplay=1&playsinline=1&rel=0`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
      <a href={`https://www.youtube.com/watch?v=${track.video}`} target="_blank" rel="noopener noreferrer">
        Watch on YouTube
      </a>
    </section>
  );
}
