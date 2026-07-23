// react custom hook file

import { useCallback,useState } from "react";
import { Alert } from 'react-native'
import { API_URL } from "../constants/api";

export const useTransactions=(userId,projectid,categoryid)=>{
    const [transactions,setTransactions]=useState([]);
    const [projectlist,setprojectlist]=useState([]);
    const [mastercategory,setmastercategory]=useState([]);
    const [masterlibrary,setmasterlibrary]=useState([]);
    const [masterlibrarybycategory,setmasterlibrarybycategory]=useState([]);
    const [materiallist,setmateriallist]=useState([]);
      
    const [summary, setSummary] = useState({
        balance: 0,
        income: 0,
        expenses: 0,
    });

    const [materialsummary, setmaterialsummary] = useState({
        balance: 0,
        income: 0,
        expenses: 0,
    });

    const [isLoading, setIsLoading]=useState(false);

    //useCallback is used for performance reasons, it will memoize the function 
    const fetchTransactions=useCallback(async()=>{
        try{
            if (!userId || !projectid) return;
            const response=await fetch(`${API_URL}/transactions/${userId}/projectlist/${projectid}`);
            const data=await response.json();
            setTransactions(data);

        }
        catch(error){
            console.error("Error fetching transactions:", error);
        }
    },[userId,projectid]);

  const fetchSummary = useCallback(async () => {
    try {
      if (!userId || !projectid) return;
      const response = await fetch(`${API_URL}/transactions/summary/${userId}/projectlist/${projectid}`);
      const data = await response.json();
      setSummary(data);
    } catch (error) {
      console.error("Error fetching summary:", error);
    }
  }, [userId,projectid]);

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
  }, [userId]);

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
  }, [fetchTransactions, fetchSummary(),userId]);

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
        }
        catch(error){
            console.error("Error fetching transactions:", error);
        }  finally {
      setIsLoading(true);
    }
    },[userId]);

  const fetchmastercategory=useCallback(async()=>{
        try{
            const response=await fetch(`${API_URL}/transactions/mastercategory/${userId}`);
            const data=await response.json();
            setmastercategory(data);
        }
        catch(error){
            console.error("Error fetching mastercategory:", error);
        }  finally {
      setIsLoading(true);
    }
    },[userId]);

  const mastercategoryloadData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      // can be run in parallel
      await Promise.all([fetchmastercategory()]);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [fetchmastercategory, userId]);

  ////Get Material Library
  
  const fetchmaterialibrarylist=useCallback(async()=>{
        try{
            const response=await fetch(`${API_URL}/transactions/masterlibrary/${userId}`);
            const data=await response.json();
            setmasterlibrary(data);
        }
        catch(error){
            console.error("Error fetching materials:", error);
        }  finally {
      setIsLoading(true);
    }
    },[userId]);

  const materialibrarylistloadData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      // can be run in parallel
      await Promise.all([fetchmaterialibrarylist()]);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [fetchmaterialibrarylist, userId]);

  const deletemateriallibrarybyid = async (id) => {
    try {
      console.log(`${API_URL}/transactions/masterlibrary/${id}`);
      const response = await fetch(`${API_URL}/transactions/masterlibrary/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete transaction");

      // Refresh data after deletion
      materialibrarylistloadData();
      Alert.alert("Success", "Transaction deleted successfully");
    } catch (error) {
      console.error("Error deleting transaction:", error);
      Alert.alert("Error", error.message);
    }
  };
  ////////////////////Get Material library by category//////////////////
  
  ////Get Material Library
  
  const fetchmaterialibrarybycategory=useCallback(async()=>{
        try{
            const response=await fetch(`${API_URL}/transactions/masterlibrary/${userId}/category/${categoryid}`);
            const data=await response.json();
            setmasterlibrarybycategory(data);
        }
        catch(error){
            console.error("Error fetching materials:", error);
        }  finally {
      setIsLoading(true);
    }
    },[userId]);

  const materialibrarybycategory = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      // can be run in parallel
      await Promise.all([fetchmaterialibrarybycategory()]);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [fetchmaterialibrarybycategory, userId]);

  ////////////////////
  ////Get Material Transaction Data
  
  const fetchmaterialTransactionData=useCallback(async()=>{
        try{
            if (!userId || !projectid) return;
            const response=await fetch(`${API_URL}/transactions/materials/${userId}/materiallist/${projectid}`);
            const data=await response.json();
            setmateriallist(data);
        }
        catch(error){
            console.error("Error fetching materials:", error);
        }  finally {
      setIsLoading(true);
    }
    },[userId,projectid]);

  const materialTransactionData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      // can be run in parallel
      await Promise.all([fetchmaterialTransactionData(),fetchmaterialsummaryData()]);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [userId,projectid]);

   ////////////////////
  ////Get Material Summary Data
  
  const fetchmaterialsummaryData=useCallback(async()=>{
        try{
          if (!userId || !projectid) return;
          console.log(`${API_URL}/transactions/materialssummary/${userId}/projectlist/${projectid}`);
            const response=await fetch(`${API_URL}/transactions/materialssummary/${userId}/projectlist/${projectid}`);
            const data=await response.json();
            setmaterialsummary(data);
        }
        catch(error){
            console.error("Error fetching materials:", error);
        }  finally {
      setIsLoading(true);
    }
    },[userId,projectid]);

  const materialsummaryData = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      // can be run in parallel
      await Promise.all([fetchmaterialsummaryData()]);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [userId,projectid]);
  ////////////////Delete Material by id
    const deletematerialbyid = async (id) => {
    try {
      console.log(`${API_URL}/materials/${id}`);
      const response = await fetch(`${API_URL}/transactions/materials/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete materials");

      // Refresh data after deletion
      materialTransactionData();
      Alert.alert("Success", "Materials deleted successfully");
    } catch (error) {
      console.error("Error deleting materials:", error);
      Alert.alert("Error", error.message);
    }
  };
   

return { transactions, summary, isLoading, loadData, deleteTransaction,projectlist,loadTransactionData,mastercategory,mastercategoryloadData,masterlibrary, materialibrarylistloadData,masterlibrarybycategory,materialibrarybycategory,materiallist, materialTransactionData,materialsummary ,materialsummaryData,deletematerialbyid,deletemateriallibrarybyid};
};