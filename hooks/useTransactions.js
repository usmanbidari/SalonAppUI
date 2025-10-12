// react custom hook file

import { useCallback,useState } from "react";
 const API_URL="https://siteestimatorapi.onrender.com/api";
//const API_URL="http://localhost:5001/api";

export const useTransactions=(userId,projectid)=>{
    const [transactions,setTransactions]=useState([]);
    const [projectlist,setprojectlist]=useState([]);
    const [summary, setSummary] = useState({
        balance: 0,
        income: 0,
        expenses: 0,
    });

    const [isLoading, setIsLoading]=useState(false);

    //useCallback is used for performance reasons, it will memoize the function 
    const fetchTransactions=useCallback(async()=>{
        try{
            const response=await fetch(`${API_URL}/transactions/${userId}/projectlist/${projectid}`);
            const data=await response.json();
            setTransactions(data);

        }
        catch(error){
            console.error("Error fetching transactions:", error);
        }
    },[userId]);

    const fetchSummary = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/transactions/summary/${userId}/projectlist/${projectid}`);
      const data = await response.json();
      setSummary(data);
    } catch (error) {
      console.error("Error fetching summary:", error);
    }
  }, [userId]);

  // const loadData = useCallback(async () => {
  //   if (!userId) return;

  //   setIsLoading(true);
  //   try {
  //     // can be run in parallel
  //     await Promise.all([fetchTransactions(), fetchSummary()]);
  //   } catch (error) {
  //     console.error("Error loading data:", error);
  //   } finally {
  //     setIsLoading(false);
  //   }
  // }, [fetchTransactions, fetchSummary, userId]);

    const loadData = useCallback(async () => {
    if (!userId) return;

    setIsLoading(true);
    try {
      // can be run in parallel
      await Promise.all([fetchProjects()]);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [fetchProjects, userId]);

 const loadTransactionData = useCallback(async () => {
    if (!userId) return;
console.log("ss");
    setIsLoading(true);
    try {
      // can be run in parallel
      await Promise.all([fetchTransactions(), fetchSummary()]);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [fetchTransactions, , fetchSummary(),userId]);

   const deleteTransaction = async (id) => {
    try {
      const response = await fetch(`${API_URL}/transactions/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete transaction");

      // Refresh data after deletion
      loadData();
      Alert.alert("Success", "Transaction deleted successfully");
    } catch (error) {
      console.error("Error deleting transaction:", error);
      Alert.alert("Error", error.message);
    }
  };

      const fetchProjects=useCallback(async()=>{
        try{
            const response=await fetch(`${API_URL}/transactions/project/${userId}`);
            const data=await response.json();
            setprojectlist(data);
console.log(data);
        }
        catch(error){
            console.error("Error fetching transactions:", error);
        }  finally {
      setIsLoading(true);
    }
    },[userId]);

return { transactions, summary, isLoading, loadData, deleteTransaction,projectlist,loadTransactionData };
};