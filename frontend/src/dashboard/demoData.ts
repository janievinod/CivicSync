export const departments = ['Roads', 'Water', 'Electricity', 'Telecom'] as const
export type Department = typeof departments[number]
export type Role = 'Coordinator' | 'Department officer' | 'Administrator'
export type User = { name: string; role: Role; department: Department }
export type Project = { id: string; title: string; department: Department; road: string; start: string; end: string; status: 'Planned' | 'In progress' | 'Completed' }
export type Conflict = { id: string; road: string; projects: [string, string]; severity: 'High' | 'Medium'; status: 'Pending' | 'Approved' | 'Rejected' | 'Changes requested'; original: string; proposed: string; reason: string }
export const projects: Project[] = [
  {id:'WO-101',title:'Water main replacement',department:'Water',road:'Velachery Main Road',start:'2027-01-06',end:'2027-01-10',status:'Planned'},
  {id:'WO-102',title:'Road resurfacing',department:'Roads',road:'Velachery Main Road',start:'2027-01-08',end:'2027-01-12',status:'Planned'},
  {id:'WO-103',title:'Underground cable laying',department:'Electricity',road:'Anna Salai',start:'2027-01-12',end:'2027-01-16',status:'Planned'},
  {id:'WO-104',title:'Fibre duct installation',department:'Telecom',road:'Anna Salai',start:'2027-01-14',end:'2027-01-17',status:'Planned'},
  {id:'WO-105',title:'Drainage repair',department:'Water',road:'Gandhi Road',start:'2027-01-04',end:'2027-01-08',status:'In progress'},
  {id:'WO-106',title:'Pothole repairs',department:'Roads',road:'Gandhi Road',start:'2027-01-06',end:'2027-01-07',status:'Planned'},
  {id:'WO-107',title:'Streetlight maintenance',department:'Electricity',road:'Sardar Patel Road',start:'2026-12-20',end:'2026-12-23',status:'Completed'},
  {id:'WO-108',title:'Fibre network survey',department:'Telecom',road:'LB Road',start:'2027-01-18',end:'2027-01-20',status:'Planned'},
]
export const initialConflicts: Conflict[] = [
  {id:'CF-001',road:'Velachery Main Road',projects:['WO-101','WO-102'],severity:'High',status:'Pending',original:'Water: 6–10 Jan · Roads: 8–12 Jan',proposed:'Water: 6–10 Jan · Roads: 11–15 Jan',reason:'Complete underground pipe replacement before resurfacing to avoid reopening newly laid road.'},
  {id:'CF-002',road:'Anna Salai',projects:['WO-103','WO-104'],severity:'Medium',status:'Pending',original:'Electricity: 12–16 Jan · Telecom: 14–17 Jan',proposed:'Electricity: 12–16 Jan · Telecom: 17–20 Jan',reason:'Separate the two excavation windows. Confirm whether joint trenching is feasible before execution.'},
  {id:'CF-003',road:'Gandhi Road',projects:['WO-105','WO-106'],severity:'High',status:'Pending',original:'Water: 4–8 Jan · Roads: 6–7 Jan',proposed:'Water: 4–8 Jan · Roads: 9–10 Jan',reason:'Finish drainage repairs and verify the road is safe to reopen before pothole repairs.'},
]
export function visibleProjects(user: User) {
  return projects.filter(p => user.role !== 'Department officer' || p.department === user.department)
}
export function visibleConflicts(user: User, conflicts: Conflict[]) {
  const ids = new Set(visibleProjects(user).map(p => p.id))
  return conflicts.filter(c => c.projects.some(id => ids.has(id)))
}
