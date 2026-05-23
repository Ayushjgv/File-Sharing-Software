import { useEffect, useState } from 'react';

type PublishResponse = {
  success: boolean
  name: string
  port: number
}

type Device = {
  id: string
  name: string
  host: string
  port: number
  addresses: string[]
}

const App = () => {
  const [port] = useState<number>(() => 5000 + Math.floor(Math.random() * 1000));
  const [hostName, setHostName] = useState<string>('');
  const [availableDevices, setAvailableDevices] = useState<Device[]>([]);
  const [publishStatus, setPublishStatus] = useState<PublishResponse | null>(null);

  useEffect(() => {
    window.ipcRenderer.getHostName().then(setHostName);
  }, []);

  useEffect(() => {
    if (!hostName) return;

    window.ipcRenderer
      .publishHost(port, hostName)
      .then(setPublishStatus)
      .catch((error) => {
        setPublishStatus({
          success: false,
          name: error instanceof Error ? error.message : 'Unknown publish error',
          port,
        });
      });
  }, [hostName, port]);

  useEffect(() => {
    const unsubscribeServiceUp = window.ipcRenderer.onServiceUp((device) => {
      setAvailableDevices((previousDevices) => {
        const deviceExists = previousDevices.some((existingDevice) => existingDevice.id === device.id);
        return deviceExists ? previousDevices : [...previousDevices, device];
      });
    });

    const unsubscribeServiceDown = window.ipcRenderer.onServiceDown((device) => {
      setAvailableDevices((previousDevices) =>
        previousDevices.filter((existingDevice) => existingDevice.id !== device.id),
      );
    });

    window.ipcRenderer.getAllDevices().then(setAvailableDevices);

    return () => {
      unsubscribeServiceUp();
      unsubscribeServiceDown();
    };
  }, []);

  return (
    <div className="min-h-screen bg-black p-6 text-white">
      <h1 className="text-2xl font-semibold">File Sharing</h1>

      <section className="mt-4 space-y-1">
        <p>Port: {port}</p>
        <p>Host: {hostName || 'Loading...'}</p>
        <p>
          Network publish:{' '}
          {publishStatus ? (publishStatus.success ? 'Published' : `Failed: ${publishStatus.name}`) : 'Waiting...'}
        </p>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-medium">Available devices</h2>
        {availableDevices.length === 0 ? (
          <p className="mt-2 text-gray-400">No devices found.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {availableDevices.map((device) => (
              <li key={device.id} className="rounded border border-gray-700 p-3">
                <div>{device.name}</div>
                <div className="text-sm text-gray-400">
                  {device.host}:{device.port}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}



export default App;
