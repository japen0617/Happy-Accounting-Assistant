import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc, 
  setDoc,
  orderBy
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Receipt } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const subscribeToReceipts = (callback: (receipts: Receipt[]) => void) => {
  const user = auth.currentUser;
  if (!user) return () => {};

  const q = query(
    collection(db, 'receipts'),
    where('ownerId', '==', user.uid),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snapshot) => {
    const receipts = snapshot.docs.map(doc => doc.data() as Receipt);
    callback(receipts);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, 'receipts');
  });
};

export const saveReceipt = async (receipt: Receipt) => {
  try {
    // Clean undefined fields for Firestore safety
    const cleanedData = JSON.parse(JSON.stringify(receipt));
    await setDoc(doc(db, 'receipts', receipt.id), cleanedData);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `receipts/${receipt.id}`);
  }
};

export const deleteReceipt = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'receipts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `receipts/${id}`);
  }
};
