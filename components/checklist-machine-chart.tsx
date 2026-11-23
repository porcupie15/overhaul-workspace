'use client';

import {Bar,BarChart,CartesianGrid,Legend,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {machineLabel} from '../lib/machine-label.mjs';

type MachineRow={machine:string;[key:string]:unknown};
const statuses=['Not started','In progress','Blocked','Done'];
const colors=['#dce4f1','#92addb','#d98288','#2f51a3'];

export default function ChecklistMachineChart({rows,customer,types,open}:{
 rows:MachineRow[];customer:boolean;types:unknown[];open:(machine:string)=>void;
}){
 if(!rows.length)return <p className="subtle">No checklist parts to chart.</p>;
 const jump=(bar:{payload?:MachineRow})=>{if(bar.payload?.machine)open(bar.payload.machine);};
 return <div className="chart checklist-machine-chart"><ResponsiveContainer width="100%" height={Math.max(175,rows.length*38+60)}>
  <BarChart data={rows} layout="vertical" barSize={customer?10:16} margin={{right:14}}>
   <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e6ebf3"/>
   <XAxis type="number" domain={customer?[0,100]:undefined} allowDecimals={false} unit={customer?'%':undefined} tick={{fontSize:10}}/>
   <YAxis type="category" dataKey="machine" width={82} interval={0} tick={({x,y,payload})=><text
    x={Number(x)-5} y={y} dy="0.35em" textAnchor="end" fontSize={11} fill="#244785"
    className="machine-chart-link" role="button" tabIndex={0}
    aria-label={'Open checklist for '+payload.value} onClick={()=>open(payload.value)}
    onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();open(payload.value);}}}>{payload.value}</text>}/>
   <Tooltip labelFormatter={value=>machineLabel(String(value),types)} formatter={(value,name)=>[customer?value+'%':value,name]}/>
   <Legend iconType="circle" wrapperStyle={{fontSize:11}}/>
   {customer?<><Bar dataKey="progress" name="Work complete" fill="#2f51a3" onClick={jump} cursor="pointer"/>
    <Bar dataKey="receipt" name="Replacement matched" fill="#83b8b0" onClick={jump} cursor="pointer"/></>:
    statuses.map((status,index)=><Bar key={status} dataKey={status} stackId="status" fill={colors[index]} onClick={jump} cursor="pointer"/>)}
  </BarChart>
 </ResponsiveContainer></div>;
}
