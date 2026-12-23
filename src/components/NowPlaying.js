import { useEffect, useRef, useState } from 'react';

// Background music, streamed by the official YouTube player. YouTube asks for its video to stay
// visible (at least 200 x 200) while it plays, so it doubles as the record sleeve.
// If YouTube can't be reached, the site's own soundtrack plays instead.
const YOUTUBE = 'https://www.youtube-nocookie.com';
const VOLUME = 45;
const GIVE_UP_AFTER = 9000;
const PLAYING = 1;
const BUFFERING = 3;

const send = (frame, message) => frame?.contentWindow?.postMessage(JSON.stringify({ id: 'deck', channel: 'widget', ...message }), YOUTUBE);
const command = (frame, func, ...args) => send(frame, { event: 'command', func, args });

export default function NowPlaying({ songs, quiet, onBackup }) {
  const frame = useRef(null);
  const [state, setState] = useState(null); // What YouTube says it is doing
  const [current, setCurrent] = useState(songs[0].video);
  const [backup, setBackup] = useState(false);
  const spinning = backup || state === PLAYING;
  const song = songs.find((s) => s.video === current) || songs[0];

  // Listen to the player
  useEffect(() => {
    if (backup) return undefined;
    let heard = false;
    let last = null;
    let resume = false;
    const giveUp = () => setBackup(true);
    const onMessage = (event) => {
      if (event.origin !== YOUTUBE || event.source !== frame.current?.contentWindow) return;
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      if (data.event === 'onError') giveUp();
      if (!heard) {
        heard = true;
        clearInterval(hello);
        clearTimeout(timer);
        command(frame.current, 'setVolume', VOLUME);
      }
      const info = data.info;
      if (!info || typeof info !== 'object') return;
      if ('playerState' in info) {
        last = info.playerState;
        setState(last);
      }
      if (info.videoData?.video_id) setCurrent(info.videoData.video_id);
    };
    const onVisibility = () => {
      if (document.hidden) {
        resume = last === PLAYING || last === BUFFERING;
        if (resume) command(frame.current, 'pauseVideo');
      } else if (resume) command(frame.current, 'playVideo');
    };
    const onBlocked = (event) => {
      if (event.blockedURI.startsWith(YOUTUBE)) giveUp();
    };
    const hello = setInterval(() => send(frame.current, { event: 'listening' }), 300);
    const timer = setTimeout(giveUp, GIVE_UP_AFTER);
    window.addEventListener('message', onMessage);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('securitypolicyviolation', onBlocked);
    return () => {
      clearInterval(hello);
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('securitypolicyviolation', onBlocked);
    };
  }, [backup]);

  useEffect(() => {
    onBackup(backup);
    return () => onBackup(false);
  }, [backup, onBackup]);

  // Duck the music while falling into a hollow
  useEffect(() => {
    command(frame.current, 'setVolume', quiet ? 12 : VOLUME);
  }, [quiet]);

  const [first] = songs;
  const query = new URLSearchParams({
    autoplay: 1,
    loop: 1,
    playlist: songs.map((s) => s.video).join(','),
    playsinline: 1,
    rel: 0,
    enablejsapi: 1,
    origin: window.location.origin,
  });

  return (
    <section className={`deck ${spinning ? 'spinning' : ''} ${backup ? 'backup' : ''}`} aria-label="Music">
      <div className="disc" aria-hidden="true" />
      {!backup && (
        <iframe
          ref={frame}
          title="60% Daily on YouTube"
          src={`${YOUTUBE}/embed/${first.video}?${query}`}
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
      <div className="credit">
        <span role="status">
          {spinning ? 'Playing now' : state === null || state === BUFFERING ? 'Loading music' : 'Tap the video to play'}
        </span>
        {backup ? (
          <>
            <b>Site soundtrack</b>
            <span>Made for this portfolio</span>
          </>
        ) : (
          <>
            <b>{song.name}</b>
            <a href={`https://www.youtube.com/watch?v=${song.video}`} target="_blank" rel="noopener noreferrer">
              {song.artist}
            </a>
          </>
        )}
      </div>
    </section>
  );
}
