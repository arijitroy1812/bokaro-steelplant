import { Bell, ClipboardList, FileBarChart, LayoutDashboard, Building2, CheckCircle2, ScrollText, Settings, Users, Clock } from 'lucide-react';

export type NavItem = { label: string; href?: string; icon?: any; perms?: string[]; badge?: 'approvals' | 'notifications'; children?: NavItem[] };

export const NAV: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, perms: ['dashboard.view'] },
  { label: 'Plant Management', icon: Building2, perms: ['plant.view'], children: [
    { label: 'All Plants', href: '/plants' },
    { label: 'Equipment Management', href: '/equipment', perms: ['equipment.view'] },
    { label: 'Equipment Categories', href: '/equipment/categories', perms: ['equipment.view'] },
  ] },
  { label: 'Digital Logbook', icon: ClipboardList, perms: ['logbook.create', 'logbook.view', 'logbook.view_own', 'logbook.view_approved'], children: [
    { label: 'Daily Logbook', href: '/logbook?view=today' },
    { label: 'Create Logbook', href: '/logbook/new', perms: ['logbook.create'] },
    { label: 'My Entries', href: '/logbook?view=mine', perms: ['logbook.create'] },
    { label: 'Draft Entries', href: '/logbook?view=drafts', perms: ['logbook.create'] },
    { label: 'Submitted Entries', href: '/logbook?view=submitted' },
  ] },
  { label: 'Shift Management', icon: Clock, perms: ['shift.view'], children: [
    { label: 'Shift List', href: '/shifts?tab=list' },
    { label: 'Shift Configuration', href: '/shifts?tab=config', perms: ['shift.manage'] },
    { label: 'Shift Assignment', href: '/shifts?tab=assign' },
  ] },
  { label: 'Approvals', icon: CheckCircle2, perms: ['approval.review', 'approval.view'], badge: 'approvals', children: [
    { label: 'Pending Approvals', href: '/approvals?status=SUBMITTED' },
    { label: 'Approved Entries', href: '/approvals?status=APPROVED' },
    { label: 'Rejected Entries', href: '/approvals?status=REJECTED' },
    { label: 'Approval History', href: '/approvals/history' },
  ] },
  { label: 'Reports & Analytics', icon: FileBarChart, perms: ['report.view'], children: [
    { label: 'Daily Reports', href: '/reports?type=daily' },
    { label: 'Weekly Reports', href: '/reports?type=weekly' },
    { label: 'Monthly Reports', href: '/reports?type=monthly' },
    { label: 'Plant-wise Reports', href: '/reports?type=plant' },
    { label: 'Equipment-wise Reports', href: '/reports?type=equipment' },
    { label: 'Custom Reports', href: '/reports?type=custom' },
  ] },
  { label: 'User Management', icon: Users, perms: ['user.view'], children: [
    { label: 'All Users', href: '/users' },
    { label: 'Add User', href: '/users?new=1', perms: ['user.manage'] },
    { label: 'Roles & Permissions', href: '/users/roles', perms: ['role.manage'] },
  ] },
  { label: 'Notifications', href: '/notifications', icon: Bell, perms: ['notification.view'], badge: 'notifications' },
  { label: 'Audit Logs', href: '/audit-logs', icon: ScrollText, perms: ['audit.view'] },
  { label: 'Settings', icon: Settings, perms: ['settings.manage'], children: [
    { label: 'General Settings', href: '/settings?tab=general' },
    { label: 'Company Settings', href: '/settings?tab=company' },
    { label: 'Logbook Configuration', href: '/settings?tab=logbook' },
    { label: 'Notification Settings', href: '/settings?tab=notifications' },
  ] },
];
