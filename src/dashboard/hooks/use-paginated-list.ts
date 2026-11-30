import { useReducer } from 'react';

interface PaginatedListState<T> {
  items: T[];
  cursor: string | null;
  searchTerm: string;
}

type PaginatedListAction<T> =
  | { type: 'ADD_ITEMS'; payload: T[] }
  | { type: 'SET_ITEMS'; payload: T[] }
  | { type: 'SET_CURSOR'; payload: string | null }
  | { type: 'SET_SEARCH_TERM'; payload: string }
  | { type: 'RESET' };

function paginatedListReducer<T>(
  state: PaginatedListState<T>,
  action: PaginatedListAction<T>,
): PaginatedListState<T> {
  switch (action.type) {
    case 'ADD_ITEMS':
      return { ...state, items: [...state.items, ...action.payload] };
    case 'SET_ITEMS':
      return { ...state, items: action.payload };
    case 'SET_CURSOR':
      return { ...state, cursor: action.payload };
    case 'SET_SEARCH_TERM':
      return { ...state, searchTerm: action.payload };
    case 'RESET':
      return { items: [], cursor: null, searchTerm: '' };
    default:
      return state;
  }
}

export function usePaginatedList<T = unknown>() {
  const [state, dispatch] = useReducer(paginatedListReducer<T>, {
    items: [],
    cursor: null,
    searchTerm: '',
  });

  return {
    items: state.items,
    cursor: state.cursor,
    searchTerm: state.searchTerm,
    addItems: (items: T[]) => dispatch({ type: 'ADD_ITEMS', payload: items }),
    setItems: (items: T[]) => dispatch({ type: 'SET_ITEMS', payload: items }),
    setCursor: (cursor: string | null) =>
      dispatch({ type: 'SET_CURSOR', payload: cursor }),
    setSearchTerm: (term: string) =>
      dispatch({ type: 'SET_SEARCH_TERM', payload: term }),
    reset: () => dispatch({ type: 'RESET' }),
  };
}
