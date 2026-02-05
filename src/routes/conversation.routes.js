import {Router} from 'express';
import {
    createConversation,
    getUserConversations,
    deleteMessage,
    getConversationById,
    sendMessage,
    updateMessage
} from '../controllers/conversation.controller.js';
import auth from '../middleware/auth.js';

const router = Router();

router.use(auth);

router.post('/create', createConversation);
router.get('/all', getUserConversations);
router.get('/:id', getConversationById);
router.post('/:conversationId/send', sendMessage);
router.put('/:conversationId/update/:messageId', updateMessage);
router.delete('/:conversationId/delete/:messageId', deleteMessage);

export default router;