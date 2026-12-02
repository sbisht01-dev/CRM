import { useUi } from '@/store/UiStore';
import { AddCompanyModal } from './AddCompanyModal';
import { AddContactModal } from './AddContactModal';
import { AddOpportunityModal } from './AddOpportunityModal';
import { AddTaskModal } from './AddTaskModal';
import { CommandPalette } from './CommandPalette';
import { LogActivityModal } from './LogActivityModal';
import { MoveStageModal } from '../Pipeline';

/** Mounts every global modal once; pages open them through useUi().open(). */
export function ModalHost() {
  const { modal, close } = useUi();
  return (
    <>
      <AddCompanyModal open={modal?.kind === 'addCompany'} onClose={close} />
      <AddContactModal open={modal?.kind === 'addContact'} onClose={close} companyId={modal?.kind === 'addContact' ? modal.companyId : undefined} />
      <LogActivityModal
        open={modal?.kind === 'logActivity'}
        onClose={close}
        {...(modal?.kind === 'logActivity' ? { companyId: modal.companyId, contactId: modal.contactId, type: modal.type, taskId: modal.taskId } : {})}
      />
      <AddTaskModal open={modal?.kind === 'addTask'} onClose={close} {...(modal?.kind === 'addTask' ? { companyId: modal.companyId, contactId: modal.contactId, due: modal.due, schedule: modal.schedule } : {})} />
      <AddOpportunityModal open={modal?.kind === 'addOpportunity'} onClose={close} companyId={modal?.kind === 'addOpportunity' ? modal.companyId : undefined} />
      <MoveStageModal />
      <CommandPalette open={modal?.kind === 'command'} onClose={close} />
    </>
  );
}
