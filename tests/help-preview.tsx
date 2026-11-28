import React from 'react';
import '../app/workspace.css';
import '../app/thai-fonts.css';
import '../app/theme-preview.css';
import {createRoot} from 'react-dom/client';
import InteractiveHelp from '../components/interactive-help';
const role=new URLSearchParams(location.search).get('role')||'engineer';
createRoot(document.getElementById('root')!).render(<main style={{fontFamily:'Arial',padding:30}}><h1>Interactive guide · isolated UI preview</h1><p>No service database is connected.</p><InteractiveHelp role={role} projectOpen={true} onNavigate={view=>{document.getElementById('navigation-result')!.textContent='Requested page: '+view;}}/><p id="navigation-result" role="status"/></main>);
