import { useEffect, useRef, useState } from 'react';
import { FaBackwardStep, FaForwardStep, FaPause, FaPlay } from 'react-icons/fa6';

// Plays 60% Daily through the official YouTube player. YouTube asks for its video to stay
// visible (at least 200 x 200) while it plays, so it is the screen of a little
// music player and the click wheel below works it.
const YOUTUBE = 'https://www.youtube-nocookie.com';
const VOLUME = 45;
const GIVE_UP_AFTER = 7000;
const REPLY_AFTER_LOAD = 1500; // The player answers right after loading, unless it was blocked
const PLAYING = 1;
const BUFFERING = 3;

const send = (frame, message) => frame?.contentWindow?.postMessage(JSON.stringify({ id: 'ipod', channel: 'widget', ...message }), YOUTUBE);
const command = (frame, func, ...args) => send(frame, { event: 'command', func, args });

export default function SongPlayer({ songs, quiet, onClose, onFail }) {
  const frame = useRef(null);
  const [state, setState] = useState(null); // What YouTube says it is doing
  const [current, setCurrent] = useState(songs[0].video);
  const loaded = useRef(null);
  const playing = state === PLAYING;
  const song = songs.find((s) => s.video === current) || songs[0];

  // Listen to the player
  useEffect(() => {
    let heard = false;
    let last = null;
    let resume = false;
    const onMessage = (event) => {
      if (event.origin !== YOUTUBE || event.source !== frame.current?.contentWindow) return;
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      if (data.event === 'onError') onFail();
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
      if (event.blockedURI.startsWith(YOUTUBE)) onFail();
    };
    const hello = setInterval(() => send(frame.current, { event: 'listening' }), 300);
    let timer = setTimeout(onFail, GIVE_UP_AFTER);
    loaded.current = () => {
      if (heard) return;
      clearTimeout(timer);
      timer = setTimeout(onFail, REPLY_AFTER_LOAD);
    };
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
  }, [onFail]);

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

  const Toggle = playing ? FaPause : FaPlay;
  const toggle = () => command(frame.current, playing ? 'pauseVideo' : 'playVideo');

  return (
    <section className="ipod" aria-label="Music">
      <div className="now">
        <span role="status">{playing ? 'Playing now' : state === null || state === BUFFERING ? 'Loading music' : 'Paused'}</span>
        <b>{song.name}</b>
        <a href={`https://www.youtube.com/watch?v=${song.video}`} target="_blank" rel="noopener noreferrer">
          {song.artist}
        </a>
      </div>
      <iframe
        ref={frame}
        title="60% Daily on YouTube"
        src={`${YOUTUBE}/embed/${first.video}?${query}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => loaded.current?.()}
      />
      <div className="wheel">
        <button type="button" className="menu" aria-label="Menu: back to site music" title="Back to site music" onClick={onClose}>
          Menu
        </button>
        <button type="button" className="last" aria-label="Previous song" onClick={() => command(frame.current, 'previousVideo')}>
          <FaBackwardStep aria-hidden="true" />
        </button>
        <button type="button" className="skip" aria-label="Next song" onClick={() => command(frame.current, 'nextVideo')}>
          <FaForwardStep aria-hidden="true" />
        </button>
        <button type="button" className="hit" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>
          <Toggle aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
