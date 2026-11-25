import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Linkedin, Mail, Phone, UserPlus } from 'lucide-react';
import { contactStatus, missingInfo, type CompanyView } from '@/lib/derive';
import { cx } from '@/lib/format';
import type { ID } from '@/lib/types';
import { Avatar, Button, Card, CardHeader, EmptyState } from '@/components/ui';
import { ContactBadge, channelHref } from '@/components/crm/meta';
import { useCrm } from '@/store/CrmStore';
import { useUi } from '@/store/UiStore';
import s from './Workbench.module.css';

interface Props {
  view: CompanyView;
  selected: ID | null;
  onSelect: (id: ID | null) => void;
}

export function ContactsPanel({ view: v, selected, onSelect }: Props) {
  const { state } = useCrm();
  const { open } = useUi();

  return (
    <Card>
      <CardHeader
        title={`Contacts (${v.contacts.length})`}
        subtitle={v.contacts.length ? 'Select a person to see their history.' : 'Find the decision-makers.'}
        actions={
          <Button size="sm" variant="soft" icon={<UserPlus size={14} />} onClick={() => open({ kind: 'addContact', companyId: v.company.id })}>
            Add
          </Button>
        }
      />
      {v.contacts.length === 0 ? (
        <EmptyState compact title="No contacts yet" description="Add plant heads, EHS, operations or maintenance leads." />
      ) : (
        <ul className={s.contacts}>
          <AnimatePresence initial={false}>
            {v.contacts.map((c) => {
              const st = contactStatus(c, state.activities);
              const missing = missingInfo(c);
              const plant = v.company.plants.find((p) => p.id === c.plantId);
              const active = selected === c.id;
              return (
                <motion.li key={c.id} layout initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                  <div
                    className={cx(s.contact, active && s.contactActive)}
                    role="button"
                    tabIndex={0}
                    aria-pressed={active}
                    onClick={() => onSelect(active ? null : c.id)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(active ? null : c.id))}
                  >
                    <Avatar name={c.name} size={36} />
                    <div className={s.contactText}>
                      <p className={s.contactName}>
                        <span className="truncate">{c.name}</span>
                        {missing.length >= 2 && (
                          <span title={`Missing ${missing.join(', ')}`} className={s.missing}>
                            <AlertCircle size={13} />
                          </span>
                        )}
                      </p>
                      <p className="caption truncate">
                        {c.designation || c.department}
                        {plant ? ` · ${plant.name}` : ''}
                      </p>
                    </div>
                    <ContactBadge status={st} size="sm" />
                  </div>
                  <AnimatePresence>
                    {active && (
                      <motion.div className={s.contactActions} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                        <div className={s.contactActionsInner}>
                          {(['call', 'email', 'linkedin'] as const).map((t) => {
                            const href = channelHref(t, c);
                            const Icon = t === 'call' ? Phone : t === 'email' ? Mail : Linkedin;
                            return (
                              <a
                                key={t}
                                className={cx(s.channelBtn, !href && s.channelOff)}
                                href={href}
                                target={t === 'linkedin' ? '_blank' : undefined}
                                rel="noreferrer"
                                aria-disabled={!href}
                                onClick={(e) => {
                                  if (!href) e.preventDefault();
                                  open({ kind: 'logActivity', companyId: v.company.id, contactId: c.id, type: t });
                                }}
                                title={href ? `${t} ${c.name}` : `No ${t === 'call' ? 'phone' : t} on file`}
                              >
                                <Icon size={15} />
                              </a>
                            );
                          })}
                          <Button size="sm" variant="primary" onClick={() => open({ kind: 'logActivity', companyId: v.company.id, contactId: c.id })}>
                            Log activity
                          </Button>
                          <Link to={`/app/contacts/${c.id}`} className={s.profileLink}>
                            Profile
                          </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </Card>
  );
}
