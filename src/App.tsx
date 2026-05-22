import React,{useState , useEffect, useMemo} from 'react';

type PublishResponse = {
  success: boolean
  name: string
  port: number
}

const App = () => {
  const [PORT, setPORT] = useState<number>(80);
  const [HostName, setHostName] = useState<string>('');
  const [AvailableDevices, setAvailableDevices] = useState<any[]>([]);

  //port

  useEffect(() => {
    const randomPort:number = (5000+Math.floor(Math.random()*1000));
    setPORT(randomPort);
  }, []);

  //get hostname

  useEffect(() => {
    getHostName();
  }, [PORT]);
  

  //publish to network

  useEffect(() => {
    if(!HostName) return;
    publishNetwork();
  }, [PORT, HostName]);

  //get published networks

  useEffect(()=>{
    getAllDevices();
  },[]);

  //react hooks 
  


  //

  const getHostName = async():Promise<void>=>{
    const hostName:string = await window.ipcRenderer.getHostName();
    setHostName(hostName);
  }

  const publishNetwork = async (): Promise<PublishResponse> => {
    const res = await window.ipcRenderer.publishHost(PORT, HostName);
    console.log(res);
    return res;
  }

  const getAllDevices = async():Promise<void>=>{
    const res = await window.ipcRenderer.getAllDevices();
    console.log(res);
    setAvailableDevices(res);
  }

  return (
    <div className='bg-black h-screen text-white'>
      App,
      {PORT},
      {HostName}
      {
       AvailableDevices.map((device, index) =>(
        <div key={index}>
          {device.name} - {device.port}
        </div>
      ))
      }
    </div>
  )
}



export default App;
