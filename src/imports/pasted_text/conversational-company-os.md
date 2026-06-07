# Product
  Design the operator UI for "Conversational Company OS" — a B2B SaaS     
  product that                                                            
  gives a company one unified AI brain across three modes: Lead Gen,    
  Support, and                                                            
  live Co-Pilot during sales/support calls. The same memory powers all
  three. A                                                                
  person who starts as a prospect, joins a sales call, then returns for
  support                                                                 
  should be recognized as the same account journey.
                                                                          
  # Demo Company (use in every screen)
  Northstar Robotics — a B2B warehouse-automation platform. Sample data   
  should                                                                  
  reference: pricing docs, integration guides (Meridian ERP, SAP,       
  NetSuite),                                                              
  warehouse SKUs, robot fleet uptime, customer companies like "Brightlane
  Logistics"                                                              
  and "Atlas Fulfillment".                
                                                                          
  # Primary user (who's looking at this screen)                           
  An internal company operator — sales rep, support rep, or admin. They 
  are at a                                                                
  desk, on a 14"–27" screen, juggling 6+ live conversations. They need to
  glance at                                                               
  the dashboard and instantly know what's happening and what needs their
  attention.                                                              
  This is not a consumer app.             
                                                                          
  # Screens to design (in priority order) 
  1. **Company Brain dashboard (`/`)** — the home screen. Shows:        
     - Three product-mode cards (Lead Gen, Co-Pilot, Support) with live   
  metrics                                                                 
       ("12 qualified leads", "1 room live", "4 open tickets")            
     - A unified customer-journey timeline showing the same account moving
   through                                                                
       prospect → call → customer → support                               
     - "What the AI knows" memory panel listing recently-indexed documents
   with                                                                   
       source attribution                                               
     - "Needs your review" queue: AI-drafted follow-ups, escalations,     
  external                                                                
       actions awaiting human approval                                  
                                                                          
  2. **Lead inbox (`/leads`)** — Sortable list of inbound leads with score
   (0-100),                                                             
     status (new/qualified/nurture/disqualified), summary, company,       
  time-since.                                                             
     Detail pane on right: lead chat transcript + AI qualification +    
  suggested                                                               
     follow-up email draft awaiting approval.
                                                                          
  3. **Support console (`/support`)** — Customer-grounded answers. Left   
  pane:                                                                 
     customer history (tickets, meetings, docs accessed). Center: ticket  
  thread +                                                                
     AI-drafted answer **with citations** (every claim links to a source
  document                                                                
     with a confidence chip: low/medium/high). Right: escalation panel.
                                                                          
  4. **Live Co-Pilot room (`/copilot/:meetingId`)** — A live meeting view 
  during a                                                              
     sales call. Header: recording indicator, participants. Left: live    
  transcript                                                              
     (interim + final lines, speaker labels). Center: context cards stream
   — small                                                                
     cards that pop in as the AI surfaces relevant facts ("Brightlane uses
                                                                          
     Meridian ERP — our connector ships next quarter"). Right: objection  
  handler,                                                                
     suggested questions, commitments captured, action items. Footer:     
  post-call                                                               
     summary preview.                                                   
                                                                          
  5. **Documents / Memory (`/documents`)** — Indexed doc library with
  visibility                                                            
     chips (public / internal / customer / restricted), indexing status
  (pending →                                                              
     parsing → embedding → indexed / failed), source URI, last reindexed.
  Upload                                                                  
     modal with drag-and-drop.            
                                                                          
  6. **Auth screens** (`/auth/login`, `/auth/logout`) — Minimal, focused. 
  Single                                                                
     email + password field. Visible product name. No marketing fluff.    
                                                                          
  # Design system constraints                                           
  - **Mood**: a command center for a company. Serious, calm, premium.     
  Think Linear                                                            
    + Vercel + Stripe Dashboard — not a chatbot widget, not a hackathon 
  demo.                                                                   
  - **Density**: medium-dense. Operators want lots of information visible.
   Avoid                                                                  
    ChatGPT-style giant whitespace, but never feel cramped.
  - **Palette**: neutral base (white / off-white surfaces in light mode,  
  near-black                                                              
    in dark mode). A single accent color for primary actions and AI       
  signal. Status                                                          
    colors only where semantic (success green, warning amber, danger red).
   No                                                                     
    gradients. No glassmorphism. No neon. 
  - **Typography**: one sans-serif family (suggest Inter or Geist). 4     
  sizes max:                                                              
    display / heading / body / micro. Tabular numerals everywhere a number
   can change.                                                            
  - **Components needed**: nav rail (left), top bar with search + user
  menu, status                                                            
    pills, confidence chips (low/med/high), citation links with hover
  preview,                                                                
    cards with subtle borders (not shadows), data tables with sticky
  headers,                                                                
    empty / loading / error states for every list and detail view, toast
    notifications, modals.                                                
  - **AI signal**: anywhere the AI generated or proposed something, mark
  it with a                                                               
    small, unobtrusive sparkle/star glyph and a "review" affordance. Never
   let the                                                                
    user mistake an AI draft for a fact.  
  - **Trust cues**: citations must be visible without being noisy.        
  Confidence chips                                                        
    next to AI answers. Recording dot pulsing red in the live room.     
  Visibility chip                                                         
    on every document.                    
                                                                          
  # States to design (each screen)        
  - Default / populated                                                 
  - Loading (skeleton, not spinners where possible)                       
  - Empty (with a useful CTA, not a sad face)
  - Error (with retry, not "something went wrong")                        
  - Permission denied (when the actor isn't allowed to see something)
  - Live / streaming (only for Co-Pilot transcript and context cards)     
                                                                          
  # Responsive                                                            
  - Primary: 1440px desktop                                               
  - Adapt down to: 1024px (sidebar collapses to icons), 768px (top-tabs   
  instead of                                                              
    sidebar)                                                              
  - Mobile is secondary — operators are at desks. Don't optimize the      
  dashboard for                                                           
    phones, but the lead inbox and support console should be usable on a
  phone for                                                               
    on-the-go reps.                       
                                                                          
  # Accessibility
  - WCAG AA contrast on every text/background pair                        
  - Visible keyboard focus states                                         
  - All interactive elements have hover + focus + disabled states       
  - Status conveyed by icon + color + text, never color alone             
                                                                          
  # Anti-patterns — explicitly avoid                                    
  - Chatbot bubble UI on the main surfaces (this is an operator console,  
  not a chat app)                                                         
  - Marketing-site gradients, hero illustrations, mascots               
  - Excessive whitespace that hides density                               
  - Floating panels with shadows on shadows
  - Generic dashboard tiles with sparkline charts that say nothing        
                                                                          
  # Output                                                                
  Provide:                                                                
  - One design system page (colors, type, spacing, components)          
  - All six screens, all states                                           
  - Both light and dark modes             
  - Annotations explaining the AI signal pattern, trust cues, and citation
                                                                          
    interactions
  - Notes on which screen elements should be the next prototype priority  
                                          
  ---                                                                     
  Three tips for using this:              
                                                                          
  1. Paste it whole — Figma Make does much better with structured headings
   than free-form prose.                                                  
  2. If output is generic, add a follow-up: "Make screen 4 (Co-Pilot live 
  room) the hero. Reference the Linear inbox and Stripe Dashboard layouts.
   Use the actual sample data from the demo company throughout, not lorem 
  ipsum."                                                                 
  3. For iteration, paste a screenshot back and ask: "Densify this 
  dashboard 20%. The leftmost metric cards should be smaller. The timeline
   should be the visual anchor of the page."
                                                