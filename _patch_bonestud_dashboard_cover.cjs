const fs = require('fs');

let src = fs.readFileSync('src/components/BoneStudScreen.tsx', 'utf8');

// 1. Update stealth tab title to match Agent Dashboard
src = src.replace(
  `document.title = 'Q4 Schedule & Ledger Reconciliation';`,
  `document.title = 'Jobs4Blue - Agent Dashboard';`
);

// 2. Replace generic stealthMode block with the Jobs4Blue Agent Dashboard layout
const startMarker = `  if (stealthMode) {`;
const endMarker = `  return (\n    <div className="relative w-full h-full bg-[#070405] text-[#f2e8d5] font-mono select-none overflow-hidden flex flex-col">`;

const startIdx = src.indexOf(startMarker);
const endIdx = src.indexOf(endMarker);

if (startIdx === -1 || endIdx === -1) {
  throw new Error('Could not locate stealthMode block in BoneStudScreen.tsx');
}

const dashboardCoverJsx = `  if (stealthMode) {
    const todayStr = new Date().toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    });
    const mainRows = [
      {
        client: 'Raritan Twp, Hunterdon County, NJ',
        customer: 'Valiant Energy Service',
        job: '28283',
        date: todayStr,
        times: '800-1700',
        address: '412 Old York Rd',
        desc: 'Traffic Control - Replacing Poles & Electrical Equipment',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: \`\${todayStr} 12:52:35 PM\`,
        selected: true,
      },
      {
        client: 'Rahway, NJ',
        customer: 'Verizon',
        job: '6283',
        date: todayStr,
        times: '700-1500',
        address: '1180 St Georges Ave',
        desc: 'Traffic Control - Manhole Work',
        signups: 5,
        needed: 2,
        immed: 'No',
        awarded: \`\${todayStr} 12:59:28 PM\`,
      },
      {
        client: 'Bradley Beach, NJ',
        customer: 'JCP&L- Long Branch',
        job: '4867',
        date: todayStr,
        times: '800-1400',
        address: '604 Main St',
        desc: 'Traffic Control - Replace pole and OH transformer',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: \`\${todayStr} 1:00:00 PM\`,
      },
      {
        client: 'Bradley Beach, NJ',
        customer: 'Fernandes Construction Inc.',
        job: '4868',
        date: todayStr,
        times: '730-1700',
        address: '215 Ocean Park Ave',
        desc: 'Traffic Control',
        signups: 0,
        needed: 3,
        immed: 'No',
        awarded: \`\${todayStr} 1:00:00 PM\`,
      },
      {
        client: 'Roselle Park, Union County, NJ',
        customer: 'Lantier Construction',
        job: '10017',
        date: todayStr,
        times: '700-1700',
        address: '309 Westfield Ave E',
        desc: 'Traffic Control',
        signups: 3,
        needed: 1,
        immed: 'No',
        awarded: \`\${todayStr} 1:00:00 PM\`,
      },
      {
        client: 'Roselle Park, Union County, NJ',
        customer: 'Crossroads Paving Company',
        job: '10018',
        date: todayStr,
        times: '700-1700',
        address: '142 Chestnut St',
        desc: 'Traffic Control - TOWN JOB ** UPDATED LOCATION: Chestnut St / Colfax Ave *** as of 11/18 @ 3PM',
        signups: 2,
        needed: 1,
        immed: 'No',
        awarded: \`\${todayStr} 1:00:00 PM\`,
      },
      {
        client: 'Plainville, CT',
        customer: 'Kovacs Construction',
        job: '11777',
        date: todayStr,
        times: '700-1500',
        address: '88 New Britain Ave',
        desc: 'Traffic Control - Unloading Concrete Pump Station',
        signups: 1,
        needed: 1,
        immed: 'No',
        awarded: \`\${todayStr} 1:04:49 PM\`,
      },
      {
        client: 'Cranford, NJ',
        customer: 'Frank Galbraith & Son',
        job: '25475',
        date: todayStr,
        times: '1500-1900',
        address: '510 South Ave E',
        desc: 'EMERGENCY Traffic Control - Curb Box Replacement',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: \`\${todayStr} 1:06:08 PM\`,
      },
      {
        client: 'Byram, NJ',
        customer: 'Gray Supply',
        job: '439',
        date: todayStr,
        times: '1900-500',
        address: '19 Route 206 N',
        desc: 'Traffic Control OVERNIGHT - GAS INSTALLATION',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: \`\${todayStr} 1:07:40 PM\`,
      },
    ];

    const transferRows = [
      {
        client: 'Carneys Point, NJ',
        customer: 'Atlantic City Electric',
        job: '424',
        date: todayStr,
        times: '800-1700',
        address: 'North Stumpy Rd/NJ-48',
        desc: 'Traffic Control',
        agency: 'Pennsville',
        needed: 1,
        awarded: \`\${todayStr} 1:01:00 PM\`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'NPK',
        job: '1516',
        date: todayStr,
        times: '800-1400',
        address: '105 County Rd 639, Bloomsbury',
        desc: 'Traffic Control - 1 Lane Closure to load Matting in JCPL Right of way',
        agency: 'Hackettstown',
        needed: 1,
        awarded: \`\${todayStr} 1:45:00 PM\`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'CRJ Contracting Corp.',
        job: '1517',
        date: todayStr,
        times: '1100-1500',
        address: '1401 Chestnut St',
        desc: 'Traffic control - water main project - 1 OFFICER NEEDED 1 FULL SHIFT AND 1 OFFICER 1100-1500',
        agency: 'Hackettstown',
        needed: 1,
        awarded: \`\${todayStr} 1:45:00 PM\`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'CRJ Contracting Corp.',
        job: '1521',
        date: todayStr,
        times: '700-1500',
        address: '1401 Chestnut St',
        desc: 'Traffic control - water main project OFFICER NEEDED 1 FULL SHIFT AND 1 OFFICER 1100-1500',
        agency: 'Hackettstown',
        needed: 1,
        awarded: \`\${todayStr} 1:45:00 PM\`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'CRJ Contracting Corp.',
        job: '1509',
        date: todayStr,
        times: '700-1500',
        address: '1401 Chestnut St Phillipsburg',
        desc: 'Traffic control - water main project',
        agency: 'Hackettstown',
        needed: 1,
        awarded: \`\${todayStr} 1:45:00 PM\`,
      },
    ];

    const mainCols = [
      'Client',
      'Customer',
      'Job #',
      'Date',
      'Times',
      'Address',
      'Description',
      'Signups',
      'Needed',
      'Immed Award',
      'Award Date/Time',
    ];

    const transferCols = [
      'Client',
      'Customer',
      'Job #',
      'Date',
      'Times',
      'Address',
      'Description',
      'Transfer Agency',
      'Needed',
      'Award Date/Time',
    ];

    return (
      <div
        style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        className="relative w-full h-full bg-white text-[#222222] overflow-auto select-text flex flex-col"
      >
        {/* Top White Logo Header */}
        <div className="px-3 py-2 bg-white flex items-center justify-between shrink-0">
          <div className="flex items-baseline gap-1.5">
            <div className="flex items-center font-black tracking-tighter text-[22px] leading-none">
              <span className="text-[#004b8d]">JOBS</span>
              <span className="mx-0.5 px-1 py-0.5 bg-[#f59e0b] text-white text-[19px] leading-none rounded-[1px]">
                4
              </span>
              <span className="text-[#004b8d]">BLUE</span>
            </div>
            <span className="text-[7.5px] font-bold tracking-[0.08em] text-[#4b5563] uppercase">
              MANAGED SERVICES FOR EXTRA DUTY
            </span>
          </div>
        </div>

        {/* Dark Charcoal Nav Bar */}
        <div className="px-4 py-2 bg-[#1c2126] text-white text-[11px] flex items-center justify-between shrink-0">
          <span className="font-normal">Agent Dashboard</span>
          <button
            type="button"
            onClick={() => setStealthMode(false)}
            className="text-white hover:underline cursor-pointer bg-transparent border-0 p-0 text-[11px]"
          >
            Logout
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className="px-3 pt-2.5 pb-2 bg-white flex flex-wrap items-center gap-4 shrink-0">
          <div className="flex flex-col gap-1">
            <div className="text-[11px] text-[#333333] text-center">Select Dates</div>
            <div className="flex items-center gap-1">
              <input
                type="text"
                readOnly
                value={todayStr}
                className="w-[74px] px-1.5 py-0.5 border border-[#b8b8b8] text-[10.5px] text-[#222222] bg-white"
              />
              <span className="px-1 py-0.5 border border-[#b8b8b8] bg-[#f3f3f3] text-[9px] text-[#555555]">
                📅
              </span>
              <input
                type="text"
                readOnly
                value={todayStr}
                className="w-[74px] px-1.5 py-0.5 border border-[#b8b8b8] text-[10.5px] text-[#222222] bg-white"
              />
              <span className="px-1 py-0.5 border border-[#b8b8b8] bg-[#f3f3f3] text-[9px] text-[#555555]">
                📅
              </span>
            </div>
            <select
              aria-label="Filter Preset"
              className="w-full px-1 py-0.5 border border-[#93c5fd] text-[10.5px] bg-white text-[#222222]"
            >
              <option value=""></option>
              <option value="all">All Active Shifts</option>
            </select>
          </div>

          <button
            type="button"
            className="px-7 py-2 bg-[#f8f8f8] hover:bg-[#eeeeee] border border-[#cccccc] text-[11px] font-bold text-[#111111] shadow-[0_1px_1px_rgba(0,0,0,0.06)]"
          >
            Clients (All)
          </button>

          <button
            type="button"
            className="px-7 py-2 bg-gradient-to-b from-[#f9f9f9] to-[#e9e9e9] hover:from-[#f0f0f0] hover:to-[#e0e0e0] border border-[#bdbdbd] text-[11px] text-[#222222] shadow-[0_1px_1px_rgba(0,0,0,0.08)]"
          >
            Search
          </button>

          <button
            type="button"
            onClick={() => setStealthMode(false)}
            title="Return to Table (~ or ESC)"
            className="px-6 py-2 bg-[#f8f8f8] hover:bg-[#eeeeee] border border-[#cccccc] text-[11px] font-bold text-[#111111] shadow-[0_1px_1px_rgba(0,0,0,0.06)] cursor-pointer"
          >
            Exit Award Mode
          </button>
        </div>

        {/* Main Dispatch Table */}
        <div className="px-2">
          <div className="border border-[#c5c9ce] overflow-x-auto">
            <table className="w-full border-collapse text-[10.5px] leading-tight">
              <thead>
                <tr className="bg-[#004b8d] text-white text-left">
                  {mainCols.map((col) => (
                    <th
                      key={col}
                      className="px-2 py-1.5 font-bold border-r border-[#0a5ca3] last:border-r-0 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
                <tr className="bg-[#dcdfe3] border-b border-[#b8bdc4]">
                  {mainCols.map((col) => (
                    <th key={\`filter-\${col}\`} className="px-1.5 py-1 border-r border-[#c5c9ce] last:border-r-0">
                      <input
                        type="text"
                        aria-label={\`Filter \${col}\`}
                        className="w-full max-w-[78px] h-[18px] px-1 bg-white border border-[#b4b9c0] text-[10px] text-[#222222]"
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mainRows.map((row) => (
                  <tr
                    key={row.job}
                    className={
                      row.selected
                        ? 'bg-[#73808c] text-[#11161b] border-b border-[#b8bdc4]'
                        : 'bg-white hover:bg-[#f1f5f9] text-[#222222] border-b border-[#e5e7eb]'
                    }
                  >
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.client}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.customer}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.job}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.date}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.times}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.address}</td>
                    <td className="px-2 py-1.5 max-w-[230px]">{row.desc}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.signups}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.needed}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.immed}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.awarded}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Open Transfers Section */}
        <div className="px-2 mt-6 pb-4">
          <div className="text-center font-bold text-[12.5px] text-[#111111] mb-1">
            Open Transfers
          </div>
          <div className="border border-[#c5c9ce] overflow-x-auto">
            <table className="w-full border-collapse text-[10.5px] leading-tight">
              <thead>
                <tr className="bg-[#004b8d] text-white text-left">
                  {transferCols.map((col) => (
                    <th
                      key={col}
                      className="px-2 py-1.5 font-bold border-r border-[#0a5ca3] last:border-r-0 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
                <tr className="bg-[#dcdfe3] border-b border-[#b8bdc4]">
                  {transferCols.map((col) => (
                    <th key={\`tr-filter-\${col}\`} className="px-1.5 py-1 border-r border-[#c5c9ce] last:border-r-0">
                      <input
                        type="text"
                        aria-label={\`Filter Transfer \${col}\`}
                        className="w-full max-w-[78px] h-[18px] px-1 bg-white border border-[#b4b9c0] text-[10px] text-[#222222]"
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transferRows.map((row) => (
                  <tr
                    key={row.job}
                    className="bg-white hover:bg-[#f1f5f9] text-[#222222] border-b border-[#e5e7eb]"
                  >
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.client}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.customer}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.job}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.date}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.times}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">
                      <span className="underline text-[#111111]">{row.address}</span>
                    </td>
                    <td className="px-2 py-1.5 max-w-[260px]">{row.desc}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.agency}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.needed}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.awarded}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

`;

src = src.slice(0, startIdx) + dashboardCoverJsx + src.slice(endIdx);

// 3. Rename top-bar button label to "Agent View [~]"
src = src.replace(`Ledger View [~]`, `Agent View [~]`);

fs.writeFileSync('src/components/BoneStudScreen.tsx', src, 'utf8');
console.log('Replaced stealthMode cover with Jobs4Blue Agent Dashboard replica.');
