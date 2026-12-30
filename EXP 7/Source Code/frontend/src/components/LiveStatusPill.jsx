import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { useSocket } from '../context/SocketContext.jsx';

export default function LiveStatusPill({ compact = false, showLabel = true }) {
  const { connectionState, socketMeta, reconnectNow } = useSocket();

  const config = {
    connected: {
      cls: 'online',
      label: compact ? 'Live' : 'Live Sync',
      title: `WebSocket connected${socketMeta?.rooms ? ` (${socketMeta.rooms.join(', ')})` : ''}`,
      Icon: Wifi,
    },
    connecting: {
      cls: 'degraded',
      label: compact ? 'Sync…' : 'Connecting…',
      title: 'Establishing secure WebSocket connection',
      Icon: RefreshCw,
    },
    reconnecting: {
      cls: 'degraded',
      label: compact ? 'Retry…' : 'Reconnecting…',
      title: 'Connection dropped. Reconnecting automatically…',
      Icon: RefreshCw,
    },
    error: {
      cls: 'offline',
      label: compact ? 'WS Off' : 'Sync Offline',
      title: 'Real-time stream unavailable. Click to retry.',
      Icon: WifiOff,
    },
    disconnected: {
      cls: 'neutral',
      label: compact ? 'Offline' : 'Disconnected',
      title: 'Real-time stream disconnected',
      Icon: WifiOff,
    },
  }[connectionState] || { cls: 'neutral', label: 'Offline', title: '', Icon: WifiOff };

  const { Icon } = config;
  const spinning = connectionState === 'connecting' || connectionState === 'reconnecting';

  return (
    <button
      type="button"
      className={`api-pill ${config.cls}`}
      title={config.title}
      onClick={() => {
        if (connectionState === 'error' || connectionState === 'disconnected') reconnectNow();
      }}
      style={{ cursor: connectionState === 'error' ? 'pointer' : 'default' }}
    >
      <Icon size={13} className={spinning ? 'spin-icon' : ''} />
      {showLabel && <span>{config.label}</span>}
    </button>
  );
}
